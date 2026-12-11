/**
 * Durchstich: «Je Einheit» gilt beim qualifizierten Mehr nur mit eigenem Häkchen (Entscheide 0084 und 0087;
 * Migration 204; Auftrag `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`, Block B).
 *
 * **Der Weg.** Eine Gemeinschaft zählt die Kopfstimmen je Einheit; das Häkchen «Gilt auch für das qualifizierte Mehr»
 * zeigt die Maske nur bei «je Einheit», und es bleibt leer. Amuster gehören drei Wohnungen zu 100, Bmuster und Cmuster je
 * eine zu 350. Ein Traktandum der wichtigeren Verwaltung (qualifiziertes Mehr) wird freigegeben; im Saal stimmt Amuster
 * Nein, Bmuster und Cmuster Ja.
 *   - Je Eigentümer: 2 Ja von 3 Kopfstimmen und 700 von 1000 Wertquoten, angenommen.
 *   - Je Einheit wäre es 2 von 5 Kopfstimmen, abgelehnt.
 * Das Protokoll sagt an der Zeile des Traktandums, dass je Eigentümer gezählt wurde, und im Kopf, dass das beim
 * qualifizierten Mehr vorkommt. Danach setzt die Verwaltung das Häkchen, und der Kasten «So wird gezählt» sagt es.
 * Die Rechnung aller Fälle misst `tests/domain/fassung-2026-12-16.test.ts`, die Datenhaltung
 * `tests/db/qualifiziert-je-einheit.test.ts`; hier geht es um den Weg von der Maske bis zum Protokoll.
 *
 * **Nur im Hauptverzeichnis gegen den Dev-Stapel** oder gegen den gebauten Stand (`ZIEL`), nach der Übernahme
 * (AGENTS.md, «Arbeiten im Worktree»):
 *
 *     node e2e/qualifiziert-je-einheit.mjs
 *
 * Die Namen beginnen mit «Prüflauf»; `scripts/testdaten-entfernen.sql` nimmt sie mit. Alle Personen sind erfunden.
 */
import { playwrightPfad } from './playwright-pfad.mjs';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { rueckfragenBestaetigen } from './rueckfrage.mjs';
import { nachAbsendung, nachladeWarter } from './absendung.mjs';
import { warteNachNavigation } from './bereit.mjs';

import { zugang } from './zugang.mjs';
import { haupttext } from './haupttext.mjs';
const PLAYWRIGHT_PFAD = playwrightPfad();
const ZIEL = process.env.ZIEL ?? 'http://127.0.0.1:3100';
const BENUTZER = process.env.BENUTZER ?? 'pruefer';
const KENNWORT = zugang('KENNWORT');
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-qualifiziert-je-einheit';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

const TITEL = 'Neue Heizung';
const LEUTE = ['Amuster', 'Bmuster', 'Cmuster'].map((n) => `${n} ${LAUF}`);
/** Je Eigentümer seine Einheiten: Bezeichnung und Quote. */
const EINHEITEN = [
	[
		['Whg A1', '100'],
		['Whg A2', '100'],
		['Whg A3', '100']
	],
	[['Whg B1', '350']],
	[['Whg C1', '350']]
];

/** Die Zeile des Traktandums (`QUALIFIZIERT_JE_EIGENTUEMER_PROTOKOLL`). */
const ZEILE = 'Die Köpfe gezählt nach dem Gesetz: eine Stimme je Eigentümer, auch wer mehrere Einheiten hat.';
/** Der Kopf (`zaehlweiseImKopf`). */
const KOPF = 'An der Einsprache und beim qualifizierten Mehr kann eine andere gelten';
/** Der Kasten «So wird gezählt» (`qualifiziertInWorten`). */
const OHNE = 'Beim qualifizierten Mehr nach dem Gesetz zählt eine Kopfstimme je Eigentümer';
const MIT = 'Die Zählung je Einheit gilt auch für das qualifizierte Mehr.';
/** Der Hinweis an der Freigabe (`HINWEIS_QUALIFIZIERT_JE_EIGENTUEMER`). */
const FREIGABEHINWEIS = 'Mindestens ein Traktandum braucht das qualifizierte Mehr.';
/** Der Vorbehalt auf Karte und Liste (`VORBEHALT_QUALIFIZIERT`). */
const VORBEHALT = 'kann eine Kopfstimme je Eigentümer zählen';
/** Ein zweites Traktandum mit einem Vergleichsergebnis, das die Köpfe anders zählt (L4). */
const WAHL = 'Bewirtschaftung mit erweiterten Befugnissen';
/** Die zwei Sätze am Vergleichsergebnis (`VERGLEICH_ZAEHLT_PROTOKOLL.je_einheit`, `vergleichZaehltLeitung`). */
const VERGLEICH_PROTOKOLL =
	'Dieses Ergebnis zählt die Köpfe je Einheit nach dem Reglement; das verkündete Ergebnis zählt nach dem Gesetz eine Stimme je Eigentümer.';
/** Die andere Richtung (`VERGLEICH_ZAEHLT_PROTOKOLL.je_eigentuemer`). */
const VERGLEICH_JE_EIGENTUEMER =
	'Dieses Ergebnis zählt die Köpfe nach dem Gesetz, eine Stimme je Eigentümer. So zählt man beim qualifizierten ' +
	'Mehr, wenn das Reglement die Zählung je Einheit nicht klar auch dafür vorsieht. Das verkündete Ergebnis richtet ' +
	'sich nach einem anderen Mehr und zählt die Köpfe je Einheit nach dem Reglement.';
const VERGLEICH_LEITUNG =
	'je Einheit, im gezählten Ergebnis je Eigentümer. Am gesetzlichen qualifizierten Mehr zählt Votum je Eigentümer, weil «Gilt auch für das qualifizierte Mehr» nicht eingestellt ist.';
/** Der Satz der Auszählmappe (`MAPPE_QUALIFIZIERT_JE_EIGENTUEMER`). */
const MAPPENSATZ = 'Ganz sicher ist ein solcher Beschluss nur, wenn er die Mehrheit je Eigentümer und je Einheit gezählt erreicht.';
const KOPF_VERGLEICH = 'Nennt das Protokoll daneben ein Ergebnis nach einer anderen Auslegung';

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

/** Der Text eines PDF hinter der Anmeldung, über `pdftotext` auf dem Wirt; ein POST trägt das Formular mit. */
async function pdftext(pfad, name, formular) {
	const antwort = formular
		? await kontext.request.post(`${ZIEL}${pfad}`, { form: formular, headers: { origin: ZIEL } })
		: await kontext.request.get(`${ZIEL}${pfad}`);
	behaupte(antwort.ok() && (antwort.headers()['content-type'] ?? '').includes('pdf'), `${pfad}: ${antwort.status()} ${antwort.headers()['content-type']}`);
	const datei = `${AUFNAHMEN}/${name}`;
	await writeFile(datei, await antwort.body());
	return execFileSync('pdftotext', ['-layout', datei, '-'], { encoding: 'utf8' }).replace(/\s+/g, ' ');
}

async function oeffneErfassung() {
	await seite.evaluate(() => {
		document
			.querySelectorAll('details:has(form[action="?/erfassen"])')
			.forEach((d) => (d.open = true));
	});
	await seite.waitForTimeout(100);
}

await mkdir(AUFNAHMEN, { recursive: true });
browser = await chromium.launch({ args: ['--no-sandbox'] });
const kontext = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
seite = await kontext.newPage();
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

console.log(`\nDas qualifizierte Mehr je Eigentümer ohne Häkchen: ${ZIEL}\n`);

let versammlung;
let gemeinschaft;

try {
	const NAME = `Prüflauf Qualifiziert je Einheit ${LAUF}`;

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

	await schritt('Das Häkchen steht nur bei «je Einheit» in der Maske, leer', async () => {
		await gehe('/gemeinschaften/neu');
		await seite.fill('input[name="name"]', NAME);
		await seite.fill('input[name="quotaDenominator"]', '1000');
		await seite.check('input[name="headCountMode"][value="per_owner"]');
		await seite.waitForTimeout(150);
		behaupte(
			(await seite.locator('input[name="qualifiedPerUnit"]').count()) === 0,
			'Das Häkchen steht auch bei «je Eigentümer»'
		);
		await seite.check('input[name="headCountMode"][value="per_unit"]');
		await seite.waitForTimeout(150);
		const haken = seite.locator('input[name="qualifiedPerUnit"]');
		behaupte((await haken.count()) === 1, 'Das Häkchen fehlt bei «je Einheit»');
		behaupte(!(await haken.isChecked()), 'Das Häkchen ist vorgesetzt');
		const text = await seitentext();
		behaupte(text.includes('Gilt auch für das qualifizierte Mehr'), 'Die Beschriftung fehlt');
		behaupte(text.includes('Setzen Sie den Haken nur, wenn Ihr Reglement'), 'Der Hilfetext fehlt');
		await seite.fill('input[name="headCountRuleSource"]', 'Art. 28 Abs. 1 Reglement');
		await abschicken(seite.locator('main button[type="submit"]').first());
		gemeinschaft = seite.url().split('/gemeinschaften/')[1].split(/[/?#]/)[0];
		behaupte(gemeinschaft, `Nicht angelegt: ${seite.url()}`);
		await gehe(`/gemeinschaften/${gemeinschaft}`);
		behaupte((await seitentext()).includes(OHNE), `Der Kasten «So wird gezählt» sagt es nicht: ${(await seitentext()).slice(0, 800)}`);
		return 'leer; der Kasten nennt die Zählung je Eigentümer';
	});

	await schritt('Amuster drei Wohnungen zu 100, Bmuster und Cmuster je eine zu 350', async () => {
		for (const [i, wer] of LEUTE.entries()) {
			await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
			const pf = seite.locator('form[action$="anlegen"]').first();
			await pf.locator('input[name="displayName"]').fill(wer);
			await abschicken(pf.locator('button[type="submit"]'));
			for (const [bezeichnung, quote] of EINHEITEN[i]) {
				await gehe(`/gemeinschaften/${gemeinschaft}/einheiten`);
				const ef = seite.locator('form[action$="anlegen"]').first();
				await ef.locator('input[name="label"]').fill(bezeichnung);
				await ef.locator('select[name="kind"]').selectOption('unit');
				await ef.locator('input[name="quote.stamm"]').fill(quote);
				await abschicken(ef.locator('button[type="submit"]'));

				await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
				const zf = seite.locator('form[action$="zuordnen"]').last();
				await waehleNachAnfang(zf.locator('select[name="unitId"]'), bezeichnung);
				await waehleNachAnfang(zf.locator('select[name="partyId"]'), wer);
				await abschicken(zf.locator('button[type="submit"]'));
			}
		}
		return 'fünf Wohnungen, drei Eigentümer';
	});

	await schritt('Versammlung mit einer wichtigeren Verwaltungshandlung, freigeben', async () => {
		await gehe('/versammlungen/neu');
		await seite.locator('input[name="art"][value="einzeln"]').check();
		await seite.waitForTimeout(150);
		await seite.locator(`input[name="gemeinschaft"][value="${gemeinschaft}"]`).check();
		await seite.fill('input[name="datum"]', '2027-12-18');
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
			.fill('Die Ölheizung wird durch eine Wärmepumpe ersetzt.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-verwaltung-wichtig');
		await abschicken(tf.locator('button[type="submit"]').first());

		// Das zweite Traktandum: Die Vorgabe zu L4 zählt qualifiziert und je Eigentümer, das einfache Mehr zum Vergleich je Einheit.
		await gehe(`/versammlungen/${versammlung}/traktanden`);
		await seite.locator('.neu button.haupt').click();
		await seite.waitForTimeout(250);
		const tf2 = seite.locator('form[action="?/anlegen"]').first();
		await tf2.locator('input[name="titel"]').fill(WAHL);
		await tf2.locator('input[name="art"][value="abstimmung"]').check();
		await seite.waitForTimeout(200);
		await tf2
			.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]')
			.first()
			.fill('Die Bewirtschaftung erhält erweiterte Befugnisse.');
		await tf2.locator('select[name="erfordernis"]').selectOption('k-bewirtschaftung-waehlen-erweitert');
		await abschicken(tf2.locator('button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/freigabe`);
		behaupte((await seitentext()).includes(FREIGABEHINWEIS), 'Der Hinweis zum qualifizierten Mehr fehlt an der Freigabe');
		behaupte((await seite.locator(`a[href="/gemeinschaften/${gemeinschaft}/angaben"]`).count()) > 0, 'Der Verweis auf die Angaben fehlt');
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 400)}`);
		return 'freigegeben';
	});

	await schritt('Papier: Zettel und Zählblatt je Eigentümer, Karte und Liste mit Vorbehalt', async () => {
		const zettel = await pdftext(`/versammlungen/${versammlung}/stimmzettel.pdf`, 'stimmzettel.pdf');
		behaupte(zettel.includes('1 Kopfstimme von 3 (je Eigentümer)'), `Amusters Zettel nennt nicht 1 von 3: ${zettel.slice(0, 1500)}`);
		behaupte(zettel.includes('statt 5.'), 'Das Zählblatt nennt die abweichende Gesamtzahl nicht');
		const liste = await pdftext(`/versammlungen/${versammlung}/unterschriftenliste.pdf`, 'unterschriftenliste.pdf');
		behaupte(liste.includes(VORBEHALT), 'Der Vorbehalt fehlt auf der Unterschriftenliste');
		const karten = await pdftext(`/versammlungen/${versammlung}/zugaenge/karten.pdf`, 'karten.pdf', { form: 'sammel' });
		behaupte(karten.includes(VORBEHALT), 'Der Vorbehalt fehlt auf der Zugangskarte');
		const mappe = await kontext.request.get(`${ZIEL}/versammlungen/${versammlung}/auszaehlung.xlsx`);
		behaupte(mappe.ok(), `Auszählmappe: ${mappe.status()}`);
		const datei = `${AUFNAHMEN}/auszaehlung.xlsx`;
		await writeFile(datei, await mappe.body());
		const blatt = execFileSync('unzip', ['-p', datei, 'xl/worksheets/*'], { encoding: 'utf8', maxBuffer: 1 << 26 });
		behaupte(blatt.includes(MAPPENSATZ), 'Der Satz zum sicheren Weg fehlt in der Auszählmappe');
		return 'vier Papiere und die Auszählmappe';
	});

	await schritt('Amuster Nein, Bmuster und Cmuster Ja: angenommen, 2 Ja von 3 Kopfstimmen', async () => {
		await gehe(`/versammlungen/${versammlung}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());
		for (const wer of LEUTE) {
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
		// Die Erfassungsliste nennt die Kopfstimmen am Traktandum (`kopfstimmenAn`): Amuster eine, nicht drei.
		const amuster = (await seite.locator('form[action="?/erfassen"] tr', { hasText: LEUTE[0] }).first().innerText()).replace(/\s+/g, ' ');
		behaupte(!/\b3 Kopfstimmen\b/.test(amuster), `Die Erfassung nennt Amuster drei Kopfstimmen: ${amuster}`);
		for (const [wer, wahl] of [
			[LEUTE[0], 'no'],
			[LEUTE[1], 'yes'],
			[LEUTE[2], 'yes']
		]) {
			await seite.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
		}
		await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
		await gehe(`/versammlungen/${versammlung}/leitung`);

		const karte = seite.locator('article.ergebnis', { hasText: TITEL }).first();
		const kasten = (await karte.innerText()).replace(/\s+/g, ' ');
		const satz = (await karte.locator('p.satz').innerText()).replace(/\s+/g, ' ');
		behaupte(satz.startsWith('Angenommen'), `Nicht angenommen: ${kasten.slice(0, 1200)}`);
		behaupte(/2 Ja von 3\b/.test(kasten) || /\b2 von 3\b/.test(kasten), `Nicht 2 von 3 Kopfstimmen: ${kasten.slice(0, 1200)}`);
		return 'angenommen nach Köpfen je Eigentümer';
	});

	await schritt('Das zweite Traktandum, damit das Protokoll ein anders zählendes Vergleichsergebnis nennt', async () => {
		await gehe(`/versammlungen/${versammlung}/leitung`);
		const zeile = seite.locator('.baum li', { hasText: WAHL }).first();
		await abschicken(zeile.locator('form[action="?/aufrufen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
		await oeffneErfassung();
		for (const [wer, wahl] of [
			[LEUTE[0], 'no'],
			[LEUTE[1], 'yes'],
			[LEUTE[2], 'yes']
		]) {
			await seite.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
		}
		await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
		await gehe(`/versammlungen/${versammlung}/leitung`);
		const kasten = (await seite.locator('article.ergebnis', { hasText: WAHL }).first().innerText()).replace(/\s+/g, ' ');
		behaupte(kasten.includes(VERGLEICH_LEITUNG), `Die Leitung liest nicht, wie das Vergleichsergebnis zählt: ${kasten.slice(0, 2400)}`);
		return 'geschlossen, mit dem Satz zur Zählweise';
	});

	await schritt('Das Protokoll sagt an der Zeile und im Kopf, wie gezählt wurde', async () => {
		await gehe(`/versammlungen/${versammlung}/protokoll`);
		await abschicken(seite.locator('form[action="?/entwurf"] button[type="submit"]').first());
		const entwurf = (await seite.locator('textarea[name="body"]').first().inputValue()).replace(/\s+/g, ' ');
		behaupte(entwurf.includes(TITEL), `Das Traktandum fehlt im Protokoll: ${entwurf.slice(0, 800)}`);
		behaupte(entwurf.includes(ZEILE), `Die Zeile zur Zählung fehlt: ${entwurf.slice(0, 2400)}`);
		behaupte(entwurf.includes(KOPF), `Der Kopf nennt das qualifizierte Mehr nicht: ${entwurf.slice(0, 2400)}`);
		behaupte(entwurf.includes(KOPF_VERGLEICH), `Der Kopf nennt das Vergleichsergebnis nicht: ${entwurf.slice(0, 2400)}`);
		behaupte(entwurf.includes(VERGLEICH_PROTOKOLL), `Der Satz am Vergleichsergebnis fehlt: ${entwurf.slice(0, 2400)}`);
		return 'Zeile, Kopf und Vergleichsergebnis';
	});

	await schritt('Umgekehrt: Zählt L4 das einfache Mehr, nennt das Protokoll das Vergleichsergebnis je Eigentümer', async () => {
		await gehe(`/gemeinschaften/${gemeinschaft}/lesarten`);
		await seite.locator('input[name="L4"][value="einfach"]').check();
		await abschicken(seite.locator('form[action="?/lesarten"] button[type="submit"]').first());
		behaupte(/Lesarten gespeichert\./.test(await seitentext()), 'Keine Quittung «Lesarten gespeichert»');

		await gehe('/versammlungen/neu');
		await seite.locator('input[name="art"][value="einzeln"]').check();
		await seite.waitForTimeout(150);
		await seite.locator(`input[name="gemeinschaft"][value="${gemeinschaft}"]`).check();
		await seite.fill('input[name="datum"]', '2027-12-19');
		await seite.fill('input[name="uhrzeit"]', '19:00');
		await seite.fill('input[name="ort"]', 'Prüfsaal');
		await abschicken(seite.locator('button[form="anlegen"]').first());
		const zweite = seite.url().split('/versammlungen/')[1]?.split(/[/?#]/)[0];
		behaupte(zweite && zweite !== 'neu' && zweite !== versammlung, `Nicht angelegt: ${seite.url()}`);

		await gehe(`/versammlungen/${zweite}/traktanden`);
		await seite.locator('.neu button.haupt').click();
		await seite.waitForTimeout(250);
		const tf = seite.locator('form[action="?/anlegen"]').first();
		await tf.locator('input[name="titel"]').fill(WAHL);
		await tf.locator('input[name="art"][value="abstimmung"]').check();
		await seite.waitForTimeout(200);
		await tf
			.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]')
			.first()
			.fill('Die Bewirtschaftung erhält erweiterte Befugnisse.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-bewirtschaftung-waehlen-erweitert');
		await abschicken(tf.locator('button[type="submit"]').first());
		await gehe(`/versammlungen/${zweite}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		await gehe(`/versammlungen/${zweite}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());
		for (const wer of LEUTE) {
			await gehe(`/versammlungen/${zweite}/anwesenheit`);
			const zeile = seite.locator('tr', { hasText: wer }).first();
			await abschicken(zeile.locator('form[action="?/bestaetigen"] button[type="submit"]:not([hidden])').first());
		}
		await gehe(`/versammlungen/${zweite}/leitung`);
		await abschicken(seite.locator('.baum li', { hasText: WAHL }).first().locator('form[action="?/aufrufen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
		await oeffneErfassung();
		for (const [wer, wahl] of [
			[LEUTE[0], 'yes'],
			[LEUTE[1], 'no'],
			[LEUTE[2], 'no']
		]) {
			await seite.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
		}
		await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
		await gehe(`/versammlungen/${zweite}/protokoll`);
		await abschicken(seite.locator('form[action="?/entwurf"] button[type="submit"]').first());
		const entwurf = (await seite.locator('textarea[name="body"]').first().inputValue()).replace(/\s+/g, ' ');
		behaupte(entwurf.includes(VERGLEICH_JE_EIGENTUEMER), `Der Satz am Vergleichsergebnis je Eigentümer fehlt: ${entwurf.slice(0, 2600)}`);
		behaupte(!entwurf.includes(VERGLEICH_PROTOKOLL), 'Das Protokoll nennt das Vergleichsergebnis in der falschen Richtung');
		return 'der Satz zur anderen Richtung steht da';
	});

	await schritt('Mit gesetztem Häkchen sagt der Kasten «So wird gezählt» es', async () => {
		await gehe(`/gemeinschaften/${gemeinschaft}/angaben`);
		const haken = seite.locator('input[name="qualifiedPerUnit"]');
		behaupte((await haken.count()) === 1, 'Das Häkchen fehlt auf der Angabenseite');
		await haken.check();
		await abschicken(seite.locator('form[action="?/speichern"] button[type="submit"]').first());
		await gehe(`/gemeinschaften/${gemeinschaft}`);
		const text = await seitentext();
		behaupte(text.includes(MIT), `Der Kasten nennt das Häkchen nicht: ${text.slice(0, 800)}`);
		behaupte(!text.includes(OHNE), 'Der Kasten nennt weiter die Zählung je Eigentümer');
		await gehe(`/gemeinschaften/${gemeinschaft}/angaben`);
		behaupte(await seite.locator('input[name="qualifiedPerUnit"]').isChecked(), 'Das Häkchen ist nach dem Speichern leer');
		return 'gespeichert und angezeigt';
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
