import { error } from '@sveltejs/kit';

class Belegt extends Error {}

/**
 * Lässt höchstens eine Zahl gleichartiger Vorgänge zugleich laufen; die übrigen
 * warten, bis sie an der Reihe sind.
 *
 * Für alles, was ein ganzes Paket im Speicher hält: annehmen, bauen, daraus lesen
 * (bis 100 MB, beim Prüfen und Bauen ein Mehrfaches davon). Gemessen am
 * 30.12.2026: Zwölf Prüfungen zugleich zu je 89 MB brauchen so rund 700 MB, der
 * Container hat 1 GB. Gezählt wird in der Anwendung und nicht nur im Proxy davor,
 * weil das Notebook im Versammlungsraum keinen hat (AD-18).
 *
 * **Wer hochlädt, stellt sich vor dem Lesen des Rumpfs an.** Solange er wartet,
 * bleibt die Datei auf der Leitung und kostet hier nichts.
 */
export function reihe(
	zugleich: number,
	/** Wie lange jemand wartet, bevor er eine Absage bekommt; ohne Angabe beliebig lange. */
	geduldMs?: number
): <T>(arbeit: () => Promise<T>) => Promise<T> {
	let frei = zugleich;
	const wartend: (() => void)[] = [];
	return async (arbeit) => {
		if (frei > 0) frei--;
		else {
			await new Promise<void>((anDerReihe, absage) => {
				let uhr: ReturnType<typeof setTimeout> | undefined;
				const platz = () => {
					clearTimeout(uhr);
					anDerReihe();
				};
				wartend.push(platz);
				if (geduldMs === undefined) return;
				uhr = setTimeout(() => {
					wartend.splice(wartend.indexOf(platz), 1);
					absage(new Belegt());
				}, geduldMs);
			});
		}
		try {
			return await arbeit();
		} finally {
			// Der Platz geht unmittelbar an den Nächsten, ohne zwischendurch frei zu sein.
			const naechster = wartend.shift();
			if (naechster) naechster();
			else frei++;
		}
	};
}

/**
 * Zweimal warten (eigenes Konto, dann alle) und hochladen bleibt zusammen unter den
 * 300 s, nach denen Node eine Anfrage ohne Satz abbricht.
 */
const GEDULD_MS = 45_000;
const annehmen = reihe(2, GEDULD_MS);
const jeKonto = new Map<string, { anstellen: ReturnType<typeof reihe>; wartend: number }>();

/**
 * Ein Paket hochladen und prüfen oder aufnehmen. Je Konto eines nach dem
 * anderen: Sonst belegte ein einzelnes beide Plätze.
 */
export async function paketAnnehmen<T>(konto: string, arbeit: () => Promise<T>): Promise<T> {
	const eigene = jeKonto.get(konto) ?? { anstellen: reihe(1, GEDULD_MS), wartend: 0 };
	jeKonto.set(konto, eigene);
	eigene.wartend++;
	try {
		return await eigene.anstellen(() => annehmen(arbeit));
	} catch (fehler) {
		if (fehler instanceof Belegt) {
			error(503, 'Es werden gerade andere Pakete geprüft. Versuchen Sie es in einer Minute noch einmal.');
		}
		throw fehler;
	} finally {
		if (--eigene.wartend === 0) jeKonto.delete(konto);
	}
}

/** 100 MB in drei Minuten sind 4,7 MBit/s; hinter einem puffernden Proxy kommt das Paket am Stück. */
export const HOCHLADEFRIST_MS = 180_000;

/** Das Formular, wenn es rechtzeitig ankommt; wer an der Reihe ist, hält sie nicht beliebig lange auf. */
export async function formularInFrist(anfrage: Request, frist = HOCHLADEFRIST_MS): Promise<FormData> {
	let uhr: ReturnType<typeof setTimeout> | undefined;
	const abgelaufen = new Promise<'zu spät'>((sagt) => {
		uhr = setTimeout(() => sagt('zu spät'), frist);
	});
	try {
		const gelesen = anfrage.formData();
		const ausgang = await Promise.race([gelesen, abgelaufen]);
		if (ausgang !== 'zu spät') return ausgang;
		gelesen.catch(() => {});
		error(503, 'Das Hochladen hat zu lange gedauert. Versuchen Sie es mit einer besseren Verbindung noch einmal.');
	} finally {
		clearTimeout(uhr);
	}
}

/** Ein Paket bauen: versiegeln oder an das Notebook abgeben. */
export const paketBauen = reihe(2);

/** Aus einem abgelegten Paket lesen. Eigene Reihe: Ein langsames Hochladen hält sie nicht auf. */
export const paketLesen = reihe(2);
