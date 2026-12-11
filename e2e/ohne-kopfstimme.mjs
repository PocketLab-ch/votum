/**
 * Durchstich: K0, die zweite Rechnung zur Kopfstimme (Entscheid 0083; Auftrag
 * `.auftraege/2026-11-27-votum-k6-zaehlpunkte-bau.md`, Block A).
 *
 * **Der Weg.** Eine Gemeinschaft zählt die Kopfstimmen je Einheit, Nebenobjekte ohne Kopfstimme. Vier Wohnungen zu
 * 240 und ein Parkplatz zu 40 von 1000; der Parkplatz gehört Emuster allein. Ein Traktandum der gewöhnlichen
 * Verwaltung (einfaches Mehr der Anwesenden und Vertretenen) wird freigegeben; im Saal sind Amuster, Bmuster, Cmuster
 * und Emuster. Amuster und Bmuster stimmen Ja, Cmuster und Emuster Nein.
 *   - Nach dem Reglement ist der Antrag angenommen: 2 Ja von 3 Kopfstimmen, nötig 2.
 *   - Mit je einer Kopfstimme für Emuster wäre er abgelehnt: 2 Ja von 4, nötig 3.
 * Die Leitung sieht mit dem Ergebnis die Warnung mit beiden Rechnungen, bevor sie es im Saal vorliest; das
 * Schliessen schreibt das Ergebnis fest, einen Schritt dazwischen gibt es nicht. Das Protokoll nennt sie nicht
 * (Entscheid 0086, «nur Leitung»). Die Rechnung aller Fälle misst
 * `tests/domain/ohne-kopfstimme.test.ts`; hier geht es um den Weg vom Saal bis zum Protokoll.
 *
 * **Nur im Hauptverzeichnis gegen den Dev-Stapel** oder gegen den gebauten Stand (`ZIEL`), nach der Übernahme
 * (AGENTS.md, «Arbeiten im Worktree»):
 *
 *     node e2e/ohne-kopfstimme.mjs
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
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-ohne-kopfstimme';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

const TITEL = 'Gartenpflege neu vergeben';
const LEUTE = ['Amuster', 'Bmuster', 'Cmuster', 'Dmuster', 'Emuster'].map((n) => `${n} ${LAUF}`);
/** Je Eigentümer seine Einheit: Bezeichnung, Art, Quote. Emuster gehört nur der Parkplatz. */
const EINHEITEN = [
	['Whg 1', 'unit', '240'],
	['Whg 2', 'unit', '240'],
	['Whg 3', 'unit', '240'],
	['Whg 4', 'unit', '240'],
	['Platz 1', 'parking', '40']
];
const IM_SAAL = [LEUTE[0], LEUTE[1], LEUTE[2], LEUTE[4]];

/** Der Anfang der Warnung an die Leitung (`ohneKopfstimmeInWorten`). */
const WARNUNG = 'Votum verkündet die Annahme nach Ihrem Reglement.';
/** Das zweite Ergebnis mit Zahlen. */
const ZWEITES = 'wäre der Antrag abgelehnt: 2 Ja von 4 Kopfstimmen, nötig 3.';
/** Ein Stück, das nur K0 sagt; es darf im Protokoll nicht stehen. */
const NUR_K0 = 'die Kopfstimme so nehmen kann';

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

await mkdir(AUFNAHMEN, { recursive: true });
browser = await chromium.launch({ args: ['--no-sandbox'] });
const kontext = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
seite = await kontext.newPage();
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

console.log(`\nK0, die zweite Rechnung zur Kopfstimme: ${ZIEL}\n`);

let versammlung;
let gemeinschaft;

try {
	const NAME = `Prüflauf Ohne Kopfstimme ${LAUF}`;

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

	await schritt('Gemeinschaft je Einheit, Nebenobjekte ohne Kopfstimme; Emuster nur mit Parkplatz', async () => {
		await gehe('/gemeinschaften/neu');
		await seite.fill('input[name="name"]', NAME);
		await seite.fill('input[name="quotaDenominator"]', '1000');
		await seite.check('input[name="headCountMode"][value="per_unit"]');
		await seite.fill('input[name="headCountRuleSource"]', 'Art. 28 Abs. 1 Reglement');
		await abschicken(seite.locator('main button[type="submit"]').first());
		gemeinschaft = seite.url().split('/gemeinschaften/')[1].split(/[/?#]/)[0];
		behaupte(gemeinschaft, `Nicht angelegt: ${seite.url()}`);

		for (const [i, wer] of LEUTE.entries()) {
			const [bezeichnung, art, quote] = EINHEITEN[i];
			await gehe(`/gemeinschaften/${gemeinschaft}/einheiten`);
			const ef = seite.locator('form[action$="anlegen"]').first();
			await ef.locator('input[name="label"]').fill(bezeichnung);
			await ef.locator('select[name="kind"]').selectOption(art);
			await ef.locator('input[name="quote.stamm"]').fill(quote);
			await abschicken(ef.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
			const pf = seite.locator('form[action$="anlegen"]').first();
			await pf.locator('input[name="displayName"]').fill(wer);
			await abschicken(pf.locator('button[type="submit"]'));

			await gehe(`/gemeinschaften/${gemeinschaft}/eigentuemer`);
			const zf = seite.locator('form[action$="zuordnen"]').last();
			await waehleNachAnfang(zf.locator('select[name="unitId"]'), bezeichnung);
			await waehleNachAnfang(zf.locator('select[name="partyId"]'), wer);
			await abschicken(zf.locator('button[type="submit"]'));
		}
		return 'vier Wohnungen zu 240, ein Parkplatz zu 40';
	});

	await schritt('Versammlung mit einem Traktandum der gewöhnlichen Verwaltung, freigeben', async () => {
		await gehe('/versammlungen/neu');
		await seite.locator('input[name="art"][value="einzeln"]').check();
		await seite.waitForTimeout(150);
		await seite.locator(`input[name="gemeinschaft"][value="${gemeinschaft}"]`).check();
		await seite.fill('input[name="datum"]', '2027-12-17');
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
			.fill('Die Gartenpflege wird ab dem nächsten Jahr einer anderen Firma übertragen.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-verwaltung-gewoehnlich');
		await abschicken(tf.locator('button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 400)}`);
		return 'freigegeben';
	});

	await schritt('Zwei Ja, zwei Nein, eines davon Emuster; die Leitung sieht mit dem Ergebnis beide Rechnungen', async () => {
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
			[IM_SAAL[2], 'no'],
			[IM_SAAL[3], 'no']
		]) {
			await seite.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
		}
		await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
		await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
		await gehe(`/versammlungen/${versammlung}/leitung`);

		const karte = seite.locator('article.ergebnis', { hasText: TITEL }).first();
		const satz = (await karte.locator('p.satz').innerText()).replace(/\s+/g, ' ');
		behaupte(satz.startsWith('Angenommen'), `Nach dem Reglement nicht angenommen: ${satz.slice(0, 400)}`);
		const kasten = (await karte.innerText()).replace(/\s+/g, ' ');
		behaupte(kasten.includes(WARNUNG), `Die Warnung fehlt an der Leitung: ${kasten.slice(0, 1600)}`);
		behaupte(kasten.includes(ZWEITES), `Das zweite Ergebnis fehlt: ${kasten.slice(0, 1600)}`);
		return 'angenommen; mit Emusters Kopfstimme abgelehnt';
	});

	await schritt('Das Protokoll und die Auswertung nennen die Warnung nicht', async () => {
		await gehe(`/versammlungen/${versammlung}/protokoll`);
		await abschicken(seite.locator('form[action="?/entwurf"] button[type="submit"]').first());
		const entwurf = (await seite.locator('textarea[name="body"]').first().inputValue()).replace(/\s+/g, ' ');
		behaupte(entwurf.includes(TITEL), `Das Traktandum fehlt im Protokoll: ${entwurf.slice(0, 800)}`);
		behaupte(!entwurf.includes(NUR_K0), 'Die Warnung zu K0 steht im Protokoll');

		await gehe(`/versammlungen/${versammlung}/auswertung`);
		behaupte(!(await seitentext()).includes(NUR_K0), 'Die Warnung zu K0 steht in der Auswertung');
		return 'nur an der Leitung';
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
