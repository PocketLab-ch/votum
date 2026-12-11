/**
 * Durchstich: das dritte Ergebnis (Nr 20, Kaskade `2026-11-19-votum-pendenzen-kaskade.md`), Lage 2 an L11.
 *
 * **Der Weg.** Eine Gemeinschaft mit fünf Eigentümern zu 400, 300, 100, 100 und 100 von 1000. Die Verwaltung
 * stellt L11 auf «Einfaches Mehr» und L13 auf «Alle Eigentümer». Ein Traktandum zur Prozessführung wird
 * freigegeben; im Saal sind nur die ersten drei, zwei stimmen Ja (700 Wertquoten), einer Nein.
 *   - Nach dem einfachen Mehr ist der Antrag angenommen (2 von 3).
 *   - Nach dem qualifizierten Mehr mit den Köpfen aller Eigentümer wäre er abgelehnt (2 von 5, nötig 3).
 *   - Mit den Köpfen der Anwesenden, wie die herrschende Lehre zählt, wäre das qualifizierte Mehr erreicht
 *     (2 von 3, nötig 2; 700 von 1000, nötig 501).
 * Leitung und Protokoll nennen dieses dritte Ergebnis mit Zahlen; an der Leitung steht der Rat ohne weitere
 * Versammlung für das Mehr (`ratNachAnnahmeNachDerLehre`). Am Ende stellt die Verwaltung beide Lesarten zurück.
 * Die Rechnung aller drei Lagen und die Sätze ohne Zahlen bei geheimer Abstimmung misst
 * `tests/domain/drittes-ergebnis.test.ts`; hier geht es um den Weg vom Saal bis zum Protokoll.
 *
 * **Nur im Hauptverzeichnis gegen den Dev-Stapel** oder gegen den gebauten Stand (`ZIEL`), nach der Übernahme
 * (AGENTS.md, «Arbeiten im Worktree»):
 *
 *     node e2e/drittes-ergebnis.mjs
 *
 * Die Namen beginnen mit «Prüflauf»; `scripts/testdaten-entfernen.sql` nimmt sie mit. Alle Personen sind erfunden.
 */
import { playwrightPfad } from './playwright-pfad.mjs';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { rueckfragenBestaetigen } from './rueckfrage.mjs';
import { nachAbsendung, nachladeWarter } from './absendung.mjs';
import { warteNachNavigation } from './bereit.mjs';

import { zugang } from './zugang.mjs';
import { haupttext } from './haupttext.mjs';
const PLAYWRIGHT_PFAD = playwrightPfad();
const ZIEL = process.env.ZIEL ?? 'http://127.0.0.1:3100';
const BENUTZER = process.env.BENUTZER ?? 'pruefer';
const KENNWORT = zugang('KENNWORT');
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-drittes-ergebnis';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

const TITEL = 'Bewirtschaftung zur Prozessführung ermächtigen';
const LEUTE = ['Amuster', 'Bmuster', 'Cmuster', 'Dmuster', 'Emuster'].map((n) => `${n} ${LAUF}`);
const QUOTEN = ['400', '300', '100', '100', '100'];
/** Nur die ersten drei sind im Saal. */
const IM_SAAL = LEUTE.slice(0, 3);

/** Das zweite Ergebnis, wie vor dem Block (geprüft). */
const ZWEITES =
	/Nach der anderen Lesart \(«Qualifiziertes Mehr»: .*\) wäre er abgelehnt: 2 Ja von 5 Kopfstimmen, nötig 3; 700 Ja von 1000 Wertquoten, nötig 501\./;
/** Das dritte Ergebnis an der Leitung (Nr 20, Lage 2). */
const DRITTES_LEITUNG =
	'So gezählt wäre auch das qualifizierte Mehr erreicht: 2 Ja von 3 Kopfstimmen, nötig 2; 700 Ja von 1000 Wertquoten, nötig 501. ' +
	'Ein Gericht würde den Beschluss wegen des Mehrs deshalb in der Regel nur aufheben, wenn es wie die andere Lesart das qualifizierte Mehr verlangt und dabei die Köpfe aller Eigentümer zählt.';
const RAT_NACH_DER_LEHRE =
	'Solange niemand anficht, braucht es für das qualifizierte Mehr nach der herrschenden Lehre keine weitere Versammlung.';
const RAT_VORHER = 'Sicher ist die Ermächtigung im Streit um das Mehr, wenn eine weitere Versammlung sie';
const DRITTES_PROTOKOLL =
	'So gezählt wäre auch das qualifizierte Mehr erreicht gewesen: 2 Ja von 3 Kopfstimmen, nötig 2; 700 Ja von 1000 Wertquoten, nötig 501.';

let nr = 0;
const fehler = [];

function behaupte(bedingung, text) {
	if (!bedingung) throw new Error(text);
}

async function waehleNachAnfang(auswahl, anfang) {
	const werte = await auswahl.locator('option').evaluateAll((os) =>
		os.map((o) => ({ wert: o.value, text: (o.textContent ?? '').trim() }))
	);
	const treffer = werte.find((o) => o.text.startsWith(anfang) && o.wert);
	behaupte(treffer, `Kein Eintrag beginnt mit «${anfang}»`);
	await auswahl.selectOption(treffer.wert);
}

let browser;
let seite;

async function schritt(titel, fn) {
	nr += 1;
	try {
		const ergebnis = await fn();
		console.log(`  ✓ ${nr} ${titel}${ergebnis ? `: ${ergebnis}` : ''}`);
	} catch (f) {
		fehler.push({ nr, titel, text: f.message });
		console.log(`  ✗ ${nr} ${titel}\n     ${f.message}`);
		try {
			await seite.screenshot({ path: `${AUFNAHMEN}/fehler-${nr}.png`, fullPage: true });
			console.log(`     Bild: ${AUFNAHMEN}/fehler-${nr}.png`);
		} catch {
			/* ohne Bild weiter */
		}
		throw f;
	}
}

async function abschicken(knopf) {
	const nachladen = nachladeWarter(seite);
	const [antwort] = await Promise.all([
		seite
			.waitForResponse((r) => r.request().method() === 'POST', { timeout: 45000 })
			.catch(() => null),
		knopf.click()
	]);
	await nachAbsendung(seite, antwort, nachladen, 300);
}

async function gehe(pfad) {
	await seite.goto(`${ZIEL}${pfad}`, { waitUntil: 'load' });
	await seite.waitForTimeout(250);
}

async function seitentext() {
	const haupt = await haupttext(seite);
	const quittungen = await seite
		.locator('.einblender')
		.innerText()
		.catch(() => '');
	return `${haupt} ${quittungen}`.replace(/\s+/g, ' ');
}

async function oeffneErfassung() {
	await seite.evaluate(() => {
		document
			.querySelectorAll('details:has(form[action="?/erfassen"])')
			.forEach((d) => (d.open = true));
	});
	await seite.waitForTimeout(100);
}

/** Der Text eines Traktandums, aufgeklappt (wie in e2e/lesarten-l2.mjs). */
async function traktandumtext() {
	await gehe(`/versammlungen/${versammlung}/traktanden`);
	const zeile = seite.locator('[data-traktandum]', { hasText: TITEL }).first();
	await zeile.locator('button.titel').click();
	await seite.waitForTimeout(400);
	return ((await zeile.textContent()) ?? '').replace(/\s+/g, ' ');
}

/** Auf der Seite der Lesarten L11 und L13 umstellen. */
async function stelleUm(gemeinschaft, l11, l13) {
	await gehe(`/gemeinschaften/${gemeinschaft}/lesarten`);
	await seite.locator(`input[name="L11"][value="${l11}"]`).check();
	await seite.locator(`input[name="L13"][value="${l13}"]`).check();
	await abschicken(seite.locator('form[action="?/lesarten"] button[type="submit"]').first());
	behaupte(/Lesarten gespeichert\./.test(await seitentext()), 'Keine Quittung «Lesarten gespeichert»');
}

await mkdir(AUFNAHMEN, { recursive: true });
browser = await chromium.launch({ args: ['--no-sandbox'] });
const kontext = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
seite = await kontext.newPage();
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

console.log(`\nDrittes Ergebnis (Nr 20), Lage 2 an L11: ${ZIEL}\n`);

let versammlung;
let gemeinschaft;

try {
	const NAME = `Prüflauf Drittes Ergebnis ${LAUF}`;

	await schritt('Anmelden', async () => {
		await gehe('/anmelden');
		await seite.fill('input[name="username"]', BENUTZER);
		await seite.fill('input[name="kennwort"]', KENNWORT);
		await abschicken(seite.locator('main button[type="submit"]'));
		await seite
			.waitForURL((u) => !new URL(u).pathname.startsWith('/anmelden'), { timeout: 15000 })
			.catch(() => {});
		behaupte(!seite.url().includes('/anmelden'), 'Anmeldung fehlgeschlagen');
	});

	await schritt('Gemeinschaft mit fünf Eigentümern', async () => {
		await gehe('/gemeinschaften/neu');
		await seite.fill('input[name="name"]', NAME);
		await seite.fill('input[name="quotaDenominator"]', '1000');
		await seite.locator('input[name="headCountMode"][value="per_owner"]').check();
		await abschicken(seite.locator('main button[type="submit"]').first());
		gemeinschaft = seite.url().split('/gemeinschaften/')[1].split(/[/?#]/)[0];
		behaupte(gemeinschaft, `Nicht angelegt: ${seite.url()}`);

		for (const [i, wer] of LEUTE.entries()) {
			await gehe(`/gemeinschaften/${gemeinschaft}/einheiten`);
			const ef = seite.locator('form[action$="anlegen"]').first();
			await ef.locator('input[name="label"]').fill(`Whg ${i + 1}`);
			await ef.locator('input[name="quote.stamm"]').fill(QUOTEN[i]);
			await abschicken(ef.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
			const pf = seite.locator('form[action$="anlegen"]').first();
			await pf.locator('input[name="displayName"]').fill(wer);
			await abschicken(pf.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
			const zf = seite.locator('form[action$="zuordnen"]').last();
			await waehleNachAnfang(zf.locator('select[name="unitId"]'), `Whg ${i + 1}`);
			await waehleNachAnfang(zf.locator('select[name="partyId"]'), wer);
			await abschicken(zf.locator('button[type="submit"]'));
		}
		return QUOTEN.join(' + ') + ' von 1000';
	});

	await schritt('L11 «Einfaches Mehr» und L13 «Alle Eigentümer»', async () => {
		await stelleUm(gemeinschaft, 'einfach', 'alle');
		await gehe(`/gemeinschaften/${gemeinschaft}/lesarten`);
		behaupte(await seite.locator('input[name="L11"][value="einfach"]').isChecked(), 'L11 steht nicht auf «einfach»');
		behaupte(await seite.locator('input[name="L13"][value="alle"]').isChecked(), 'L13 steht nicht auf «alle»');
		return 'umgestellt';
	});

	await schritt('Versammlung mit Prozessführung, freigeben', async () => {
		await gehe('/versammlungen/neu');
		await seite.locator('input[name="art"][value="einzeln"]').check();
		await seite.waitForTimeout(150);
		await seite.locator(`input[name="gemeinschaft"][value="${gemeinschaft}"]`).check();
		await seite.fill('input[name="datum"]', '2027-12-16');
		await seite.fill('input[name="uhrzeit"]', '19:00');
		await seite.fill('input[name="ort"]', 'Prüfsaal');
		await abschicken(seite.locator('button[form="anlegen"]').first());
		versammlung = seite.url().split('/versammlungen/')[1]?.split(/[/?#]/)[0];
		behaupte(versammlung && versammlung !== 'neu', `Nicht angelegt: ${seite.url()}`);

		await gehe(`/versammlungen/${versammlung}/traktanden`);
		await seite.locator('.neu button.haupt').click();
		await seite.waitForTimeout(250);
		const tf = seite.locator('form[action="?/anlegen"]').first();
		await tf.locator('input[name="titel"]').fill(TITEL);
		await tf.locator('input[name="art"][value="abstimmung"]').check();
		await seite.waitForTimeout(200);
		await tf
			.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]')
			.first()
			.fill('Die Bewirtschaftung wird ermächtigt, für die Gemeinschaft gegen die ausführende Unternehmung Klage einzureichen.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-prozessfuehrung');
		await abschicken(tf.locator('button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 400)}`);
		return 'freigegeben';
	});

	await schritt('Im Saal drei von fünf: zwei Ja, einer Nein; Leitung nennt das dritte Ergebnis', async () => {
		await gehe(`/versammlungen/${versammlung}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());
		for (const wer of IM_SAAL) {
			await gehe(`/versammlungen/${versammlung}/anwesenheit`);
			const zeile = seite.locator('tr', { hasText: wer }).first();
			behaupte(await zeile.count(), `Die Zeile von «${wer}» fehlt in der Anwesenheitsliste`);
			await abschicken(zeile.locator('form[action="?/bestaetigen"] button[type="submit"]:not([hidden])').first());
		}
		await gehe(`/versammlungen/${versammlung}/leitung`);
		const zeile = seite.locator('.baum li', { hasText: TITEL }).first();
		await abschicken(zeile.locator('form[action="?/aufrufen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
		await oeffneErfassung();
		for (const [wer, wahl] of [
			[IM_SAAL[0], 'yes'],
			[IM_SAAL[1], 'yes'],
			[IM_SAAL[2], 'no']
		]) {
			await seite.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
		}
		await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
		await gehe(`/versammlungen/${versammlung}/leitung`);

		const karte = seite.locator('article.ergebnis', { hasText: TITEL }).first();
		const satz = (await karte.locator('p.satz').innerText()).replace(/\s+/g, ' ');
		behaupte(satz.startsWith('Angenommen'), `Nach dem einfachen Mehr nicht angenommen: ${satz.slice(0, 400)}`);
		const kasten = (await karte.innerText()).replace(/\s+/g, ' ');
		behaupte(ZWEITES.test(kasten), `Das zweite Ergebnis fehlt: ${kasten.slice(0, 1400)}`);
		behaupte(kasten.includes(DRITTES_LEITUNG), `Das dritte Ergebnis fehlt an der Leitung: ${kasten.slice(0, 2000)}`);
		behaupte(kasten.includes(RAT_NACH_DER_LEHRE), `Der Rat nach der Lehre fehlt: ${kasten.slice(0, 2400)}`);
		behaupte(!kasten.includes(RAT_VORHER), `Der Rat zur weiteren Versammlung steht trotzdem: ${kasten.slice(0, 2400)}`);
		return 'angenommen; zweites abgelehnt, drittes erreicht';
	});

	await schritt('Das Protokoll nennt das dritte Ergebnis, ohne Einstellung', async () => {
		await gehe(`/versammlungen/${versammlung}/protokoll`);
		await abschicken(seite.locator('form[action="?/entwurf"] button[type="submit"]').first());
		const entwurf = (await seite.locator('textarea[name="body"]').first().inputValue()).replace(/\s+/g, ' ');
		behaupte(entwurf.includes(DRITTES_PROTOKOLL), `Das dritte Ergebnis fehlt im Protokoll: ${entwurf.slice(0, 2000)}`);
		behaupte(!entwurf.includes('Ein Gericht würde den Beschluss wegen des Mehrs'), 'Der Satz der Leitung steht im Protokoll');
		return 'Feststellung mit Zahlen';
	});

	await schritt('Zurückstellen auf die Vorgaben', async () => {
		await stelleUm(gemeinschaft, 'qualifiziert', 'anwesende');
		return '«Qualifiziertes Mehr», «Anwesende und Vertretene»';
	});
} catch {
	/* der Fehler steht schon in der Liste */
} finally {
	await seite.screenshot({ path: `${AUFNAHMEN}/zuletzt.png`, fullPage: true }).catch(() => {});
	await browser.close();
}

console.log(`\n${nr} Schritte, ${fehler.length} Befunde.\n`);
if (fehler.length) {
	for (const f of fehler) console.log(`  ✗ ${f.nr} ${f.titel}: ${f.text}`);
	process.exit(1);
}
console.log(`Alle ${nr} Schritte grün. Aufnahmen in ${AUFNAHMEN}`);
