/**
 * Durchstich: Bei Miteigentum zählt die «Mehrheit aller» nach allen
 * (Entscheid 0067, Migration 201; K3, Block A, N6, zweiter Schnitt).
 *
 * **Der Weg, die Halle des Fachberichts:** sechs Miteigentümer zu gleichen
 * Teilen, vier da, drei Ja zu einer notwendigen Reparatur (Art. 647c). Nach dem
 * Gesetz fehlt die vierte Stimme; Votum muss «abgelehnt» zeigen.
 *
 *   1. Die Halle als Miteigentum anlegen; die Seite «Lesarten» zeigt die festen
 *      Lesarten (L9, L13 und die am Mehr) ohne Wahl, mit dem Satz dazu.
 *   2. Traktandum «notwendige bauliche Massnahme»; die Karte sagt «unter allen
 *      Miteigentümern» und nicht die Zählweise des Stockwerkeigentums.
 *   3. Freigeben, eröffnen, vier anwesend, drei Ja und ein Nein: abgelehnt mit
 *      «3 Ja von 6 Kopfstimmen, nötig 4», ohne zweites Ergebnis nach den
 *      Anwesenden.
 *   4. Der Protokollentwurf nennt die Zählung des Miteigentums, den Abschnitt
 *      «Anfechtung» des Miteigentums und weder Art. 712p noch Art. 75.
 *
 * Die Rechnung hält `tests/db/miteigentum.test.ts`; hier geht es um den Weg
 * durch Masken und Leitung.
 *
 * Aufruf: `node e2e/miteigentum-abstimmung.mjs`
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
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-miteigentum-abstimmung';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
// «Prüflauf» im Namen: Daran erkennt `scripts/testdaten-entfernen.sql` die Anlagen.
const HALLE = `Halle Prüflauf Abstimmung ${LAUF}`;
const LEUTE = ['A', 'B', 'C', 'D', 'E', 'F'].map((n) => `Miteigentum ${n} ${LAUF}`);
const QUOTEN = ['167', '167', '167', '167', '166', '166'];
const TITEL = 'Defektes Tor ersetzen';

// Wortlaute aus `src/lib/domain/miteigentum.ts`, Anfang genügt.
const KARTE_KOEPFE = 'Die Köpfe zählt Votum hier unter allen Miteigentümern, auch den abwesenden';
const PROTOKOLL_KOEPFE = 'Köpfe gezählt unter allen Miteigentümern, auch den abwesenden';
const ANFECHTUNG = 'Wie ein Beschluss einer Miteigentümergemeinschaft vor Gericht angefochten wird, ist nicht geklärt.';
const LESARTEN_FEST = 'Ihre Gemeinschaft ist als Miteigentum erfasst.';

let nr = 0;
const fehler = [];

function behaupte(bedingung, text) {
	if (!bedingung) throw new Error(text);
}

function sauber(text) {
	return text.replace(/\s+/g, ' ').trim();
}

async function schritt(titel, fn) {
	nr += 1;
	try {
		const ergebnis = await fn();
		console.log(`  ${String(nr).padStart(2)} ✓ ${titel}${ergebnis ? ` — ${ergebnis}` : ''}`);
	} catch (e) {
		fehler.push(`${titel}: ${e.message}`);
		console.log(`  ${String(nr).padStart(2)} ✗ ${titel} — ${e.message}`);
		await seite
			.screenshot({ path: `${AUFNAHMEN}/fehler-${String(nr).padStart(2, '0')}.png`, fullPage: true })
			.catch(() => {});
		throw e;
	}
}

await mkdir(AUFNAHMEN, { recursive: true });
const browser = await chromium.launch();
const seite = await browser.newPage({ viewport: { width: 1440, height: 1900 } });
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

async function abschicken(knopf) {
	const nachladen = nachladeWarter(seite);
	const [antwort] = await Promise.all([
		seite.waitForResponse((r) => r.request().method() === 'POST', { timeout: 45000 }).catch(() => null),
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
	const quittungen = await seite.locator('.einblender').innerText().catch(() => '');
	return sauber(`${haupt} ${quittungen}`);
}

async function waehleNachAnfang(auswahl, anfang) {
	const werte = await auswahl
		.locator('option')
		.evaluateAll((os) => os.map((o) => ({ wert: o.value, text: (o.textContent ?? '').trim() })));
	const treffer = werte.find((o) => o.text.startsWith(anfang) && o.wert);
	behaupte(treffer, `Kein Eintrag beginnt mit «${anfang}»`);
	await auswahl.selectOption(treffer.wert);
}

try {
	let halle;
	let versammlung;

	await schritt('Anmelden', async () => {
		await gehe('/anmelden');
		await seite.fill('input[name="username"]', BENUTZER);
		await seite.fill('input[name="kennwort"]', KENNWORT);
		await abschicken(seite.locator('main button[type="submit"]'));
		await seite.waitForURL((u) => !new URL(u).pathname.startsWith('/anmelden'), { timeout: 15000 }).catch(() => {});
		behaupte(!seite.url().includes('/anmelden'), 'Anmeldung fehlgeschlagen');
	});

	await schritt('Die Halle mit sechs Miteigentümern anlegen', async () => {
		await gehe('/gemeinschaften/neu');
		await seite.fill('input[name="name"]', HALLE);
		await seite.fill('input[name="quotaDenominator"]', '1000');
		await seite.locator('input[name="headCountMode"][value="per_owner"]').check();
		await seite.locator('input[name="gemeinschaftsart"][value="miteigentum"]').check();
		await abschicken(seite.locator('main button[type="submit"]').first());
		halle = seite.url().split('/gemeinschaften/')[1]?.split(/[/?#]/)[0];
		behaupte(halle && halle !== 'neu', `Nicht angelegt: ${seite.url()}`);
		for (const [i, wer] of LEUTE.entries()) {
			await gehe(`/gemeinschaften/${halle}/einheiten`);
			const ef = seite.locator('form[action$="anlegen"]').first();
			await ef.locator('input[name="label"]').fill(`Platz ${i + 1}`);
			await ef.locator('input[name="quote.stamm"]').fill(QUOTEN[i]);
			await abschicken(ef.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${halle}/eigentuemer`);
			const pf = seite.locator('form[action$="anlegen"]').first();
			await pf.locator('input[name="displayName"]').fill(wer);
			await abschicken(pf.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${halle}/eigentuemer`);
			const zf = seite.locator('form[action$="zuordnen"]').last();
			await waehleNachAnfang(zf.locator('select[name="unitId"]'), `Platz ${i + 1}`);
			await waehleNachAnfang(zf.locator('select[name="partyId"]'), wer);
			await abschicken(zf.locator('button[type="submit"]'));
		}
		return halle;
	});

	await schritt('Die Seite «Lesarten» zeigt die festen Lesarten ohne Wahl und sagt warum', async () => {
		await gehe(`/gemeinschaften/${halle}/lesarten`);
		// Keine Knöpfe für die festen Lesarten, die feste Wahl mit dem Satz je einmal (Laienprüfung L-3;
		// Fachprüfung Z-4: L2, L4, L6, L9, L11, L12, L13, L17, `LESARTEN_FEST_IM_MITEIGENTUM`).
		const fest = ['L2', 'L4', 'L6', 'L9', 'L11', 'L12', 'L13', 'L17'];
		const knoepfe = await seite.locator(fest.map((k) => `input[name="${k}"]`).join(', ')).count();
		behaupte(knoepfe === 0, `${knoepfe} Knöpfe fester Lesarten sind noch wählbar`);
		const text = await seitentext();
		const mal = text.split(LESARTEN_FEST).length - 1;
		behaupte(mal === fest.length, `Der Satz zum Miteigentum steht ${mal}-mal da, erwartet ${fest.length}-mal`);
		behaupte(!text.includes('Dort zählt Votum immer die Anwesenden'), 'Die Geltung des Stockwerkeigentums zu L13 steht noch da');
	});

	await schritt('Versammlung und Traktandum; die Karte zählt unter allen Miteigentümern', async () => {
		await gehe('/versammlungen/neu');
		await seite.locator('input[name="art"][value="einzeln"]').check();
		await seite.waitForTimeout(150);
		await seite.locator(`input[name="gemeinschaft"][value="${halle}"]`).check();
		await seite.fill('input[name="datum"]', '2027-12-21');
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
		await tf.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]').first().fill('Das defekte Tor wird ersetzt.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-baulich-notwendig');
		await seite.waitForTimeout(300);
		await abschicken(tf.locator('button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/traktanden`);
		const zeile = seite.locator('li[data-traktandum]', { hasText: TITEL }).first();
		await zeile.locator('button.titel').click();
		await seite.waitForTimeout(400);
		const text = sauber(await zeile.textContent());
		behaupte(text.includes(KARTE_KOEPFE), `Der Kartensatz des Miteigentums fehlt: ${text.slice(0, 600)}`);
		behaupte(!/herrschende Lehre|Standardeinstellung/.test(text), `Die Zählweise des Stockwerkeigentums steht da: ${text.slice(0, 600)}`);
	});

	await schritt('Freigeben, eröffnen, vier anwesend', async () => {
		await gehe(`/versammlungen/${versammlung}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 600)}`);
		await gehe(`/versammlungen/${versammlung}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());
		for (const wer of LEUTE.slice(0, 4)) {
			await gehe(`/versammlungen/${versammlung}/anwesenheit`);
			const knopf = seite
				.locator('tr', { hasText: wer })
				.first()
				.locator('form[action="?/bestaetigen"] button[type="submit"]:not([hidden])');
			if (await knopf.count()) await abschicken(knopf.first());
		}
		const text = await seitentext();
		behaupte(/4 von 6/.test(text), `Nicht vier von sechs: ${text.slice(0, 400)}`);
	});

	await schritt('Drei Ja, ein Nein: abgelehnt, 3 von 6 Kopfstimmen, nötig 4', async () => {
		await gehe(`/versammlungen/${versammlung}/leitung`);
		const aufrufen = seite.locator('.baum li', { hasText: TITEL }).first().locator('form[action="?/aufrufen"] button[type="submit"]');
		behaupte(await aufrufen.count(), `Kein Knopf zum Aufrufen: ${(await seitentext()).slice(0, 600)}`);
		await abschicken(aufrufen.first());
		await gehe(`/versammlungen/${versammlung}/leitung`);
		await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
		await seite.evaluate(() => {
			document.querySelectorAll('details:has(form[action="?/erfassen"])').forEach((d) => (d.open = true));
		});
		const form = seite.locator('form[action="?/erfassen"]').first();
		behaupte(await form.count(), `Keine Stimmerfassung: ${(await seitentext()).slice(0, 400)}`);
		await form.locator('input[name="begruendung"]').first().fill('Prüflauf: im Saal von Hand abgestimmt.');
		for (const [i, wer] of LEUTE.slice(0, 4).entries()) {
			await form.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${i === 3 ? 'no' : 'yes'}"]`).first().check();
		}
		await abschicken(form.locator('button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/leitung`);
		const karte = seite.locator('article.ergebnis', { hasText: TITEL }).first();
		behaupte(await karte.count(), `Keine Ergebniskarte: ${(await seitentext()).slice(0, 600)}`);
		const satz = sauber(await karte.locator('p.satz').first().innerText());
		const kasten = sauber(await karte.innerText());
		behaupte(satz.startsWith('Abgelehnt'), `Nicht abgelehnt: ${satz}`);
		behaupte(satz.includes('3 Ja von 6 Kopfstimmen, nötig 4'), `Die Zahlen weichen ab: ${satz}`);
		behaupte(!/anderen Zählweise|herrschende Lehre/.test(kasten), `Zweites Ergebnis nach den Anwesenden: ${kasten.slice(0, 600)}`);
		return satz.slice(0, 90);
	});

	await schritt('Der Protokollentwurf zählt nach dem Miteigentum, ohne Art. 712p und Art. 75', async () => {
		await gehe(`/versammlungen/${versammlung}/protokoll`);
		await abschicken(seite.locator('form[action="?/entwurf"] button[type="submit"]').first());
		const roh = await seite.locator('textarea[name="body"]').first().inputValue();
		const text = sauber(roh);
		behaupte(text.includes(PROTOKOLL_KOEPFE), 'Die Zählung des Miteigentums fehlt im Protokoll');
		behaupte(text.includes(ANFECHTUNG), 'Der Abschnitt «Anfechtung» des Miteigentums fehlt');
		behaupte(!/712p|Art\. 75|herrschende Lehre/.test(text), `Ein Satz des Stockwerkeigentums steht im Protokoll: ${(text.match(/.{0,120}(712p|Art\. 75|herrschende Lehre).{0,120}/) ?? [''])[0]}`);
	});

	await seite.screenshot({ path: `${AUFNAHMEN}/leitung.png`, fullPage: true });
} catch {
	// Der Schritt hat den Befund schon notiert.
} finally {
	await browser.close();
}

if (fehler.length > 0) {
	console.log(`\n${fehler.length} Befunde:`);
	for (const f of fehler) console.log(`- ${f}`);
	process.exit(1);
}
console.log('\nAlles grün.');
