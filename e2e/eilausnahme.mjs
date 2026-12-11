/**
 * Durchstich: die Eilausnahme nach einer milderen Wahl der Leitung (Block c3a, Fassung 2026-12-08; Fach B2A-R2-F-3,
 * Fachfrage C3A-F-1-1).
 *
 * **Der Weg.** Fünf Eigentümer: Amuster, Bmuster, Cmuster und Emuster mit je 100, Dmuster mit 600. Emuster fehlt. Ein
 * Traktandum, eine wichtige Verwaltungshandlung (Art. 647b Abs. 1): Der Baum schlägt das qualifizierte Mehr vor, die Leitung wählt mit
 * Begründung das einfache. Amuster, Bmuster und Cmuster Ja, Dmuster Nein: nach Köpfen angenommen, nach dem Mehr aus Gesetz
 * und Reglement an den Wertquoten verfehlt (300 von 1000, nötig 501). Die Leitung liest «wo es nicht eilt», was eilt,
 * und in der Kurzform den Weg über die Schlichtungsbehörde. Aufbau wie `lesarten-1a-a.mjs`.
 *
 * **Nur im Hauptverzeichnis gegen den Dev-Stapel:**
 *
 *     node e2e/eilausnahme.mjs
 *
 * Die Namen beginnen mit «Prüflauf»; `scripts/testdaten-entfernen.sql` nimmt sie mit.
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
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-eilausnahme';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

const BAU = 'Hauswartvertrag abschliessen';
const NAMEN = ['Amuster', 'Bmuster', 'Cmuster', 'Dmuster', 'Emuster'];
const LEUTE = NAMEN.map((n) => `${n} ${LAUF}`);
const QUOTEN = ['100', '100', '100', '600', '100'];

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

/** Die Kennung eines Traktandums aus der Liste. */
async function traktandumId(titel) {
	await gehe(`/versammlungen/${versammlung}/traktanden`);
	const id = await seite.locator('li[data-traktandum]', { hasText: titel }).first().getAttribute('data-traktandum');
	behaupte(id, `«${titel}» steht nicht in der Liste`);
	return id;
}

async function neuesTraktandum(titel, wortlaut, knoten) {
	await gehe(`/versammlungen/${versammlung}/traktanden`);
	await seite.locator('.neu button.haupt').click();
	await seite.waitForTimeout(250);
	const tf = seite.locator('form[action="?/anlegen"]').first();
	await tf.locator('input[name="titel"]').fill(titel);
	await tf.locator('input[name="art"][value="abstimmung"]').check();
	await seite.waitForTimeout(200);
	await tf.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]').first().fill(wortlaut);
	await tf.locator('select[name="erfordernis"]').selectOption(knoten);
	await abschicken(tf.locator('button[type="submit"]').first());
}

/** Aufrufen, öffnen, Stimmen erfassen, schliessen; gibt den Text der Ergebniskarte. */
async function stimmeAb(titel, stimmen) {
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const zeile = seite.locator('.baum li', { hasText: titel }).first();
	await abschicken(zeile.locator('form[action="?/aufrufen"] button[type="submit"]').first());
	const vorher = await seitentext();
	await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
	await oeffneErfassung();
	for (const [wer, wahl] of stimmen) {
		await seite.locator('tr', { hasText: `${wer} ${LAUF}` }).first().locator(`input[type="radio"][value="${wahl}"]`).first().check();
	}
	await abschicken(seite.locator('form[action="?/erfassen"] button[type="submit"]').first());
	await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const karte = seite.locator('article.ergebnis', { hasText: titel }).first();
	return { vorher, satz: (await karte.locator('p.satz').innerText()).replace(/\s+/g, ' '), kasten: (await karte.innerText()).replace(/\s+/g, ' ') };
}

await mkdir(AUFNAHMEN, { recursive: true });
browser = await chromium.launch({ args: ['--no-sandbox'] });
const kontext = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
seite = await kontext.newPage();
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

console.log(`\nEilausnahme nach milderer Wahl: ${ZIEL}\n`);

let versammlung;

try {
	let gemeinschaft;
	const NAME = `Prüflauf Eilausnahme ${LAUF}`;

	await schritt('Anmelden', async () => {
		await gehe('/anmelden');
		await seite.fill('input[name="username"]', BENUTZER);
		await seite.fill('input[name="kennwort"]', KENNWORT);
		await abschicken(seite.locator('main button[type="submit"]'));
		await seite.waitForURL((u) => !new URL(u).pathname.startsWith('/anmelden'), { timeout: 15000 }).catch(() => {});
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
		return '100 + 100 + 100 + 600 + 100 von 1000';
	});

	await schritt('Versammlung mit einem Traktandum, die Leitung wählt milder', async () => {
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
		await neuesTraktandum(BAU, 'Die Gemeinschaft schliesst den Hauswartvertrag mit der Prüffirma ab.', 'k-verwaltung-wichtig');
		// Wie `durchspielen.mjs`, Schritt «Übersteuerung»: einfach statt qualifiziert.
		const id = await traktandumId(BAU);
		await gehe(`/versammlungen/${versammlung}/traktanden/${id}/erfordernis?ast=a-verwaltung&p=f7-1-wichtig`);
		await seite.getByText('Anderes Erfordernis setzen').first().click();
		const form = seite.locator('form[action="?/setzen"]').last();
		await form.locator('select[name="typ"]').waitFor({ state: 'visible', timeout: 5000 });
		await form.locator('select[name="typ"]').selectOption('einfaches_mehr');
		await form.locator('[name="begruendung"]').fill('Prüflauf: Entscheid der Leitung.');
		await abschicken(form.locator('button[type="submit"]').first());
		await gehe(`/versammlungen/${versammlung}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 400)}`);
		return 'einfach statt qualifiziert, freigegeben';
	});

	await schritt('Eröffnen; alle da ausser Emuster', async () => {
		await gehe(`/versammlungen/${versammlung}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());
		for (let i = 0; i < LEUTE.length + 2; i++) {
			await gehe(`/versammlungen/${versammlung}/anwesenheit`);
			const marke = await seite.evaluate((ohne) => {
				for (const f of document.querySelectorAll('form[action="?/bestaetigen"]')) {
					const knopf = f.querySelector('button[type="submit"]:not([hidden])');
					const zeile = f.closest('tr, li');
					if (knopf && zeile && !(zeile.textContent ?? '').includes(ohne)) {
						knopf.setAttribute('data-ziel', '1');
						return true;
					}
				}
				return false;
			}, LEUTE[4]);
			if (!marke) break;
			await abschicken(seite.locator('button[data-ziel="1"]').first());
		}
		return 'vier anwesend';
	});

	await schritt('Angenommen, nach Gesetz und Reglement verfehlt; was eilt (C3A-F-1-1)', async () => {
		const r = await stimmeAb(BAU, [['Amuster', 'yes'], ['Bmuster', 'yes'], ['Cmuster', 'yes'], ['Dmuster', 'no']]);
		behaupte(r.satz.startsWith('Angenommen'), `Nicht angenommen: ${r.satz.slice(0, 300)}`);
		behaupte(/wäre er abgelehnt: .*300 Ja von 1000 Wertquoten, nötig 501\./.test(r.kasten), `Das Ergebnis nach Gesetz und Reglement fehlt: ${r.kasten.slice(0, 1500)}`);
		behaupte(
			r.kasten.includes('Führen Sie ihn deshalb, wo es nicht eilt, erst aus, wenn diese Fristen abgelaufen sind und die Nachfrage unten nichts ergeben hat.'),
			`«wo es nicht eilt» fehlt: ${r.kasten.slice(0, 2500)}`
		);
		behaupte(
			r.kasten.includes('Was eilt, darf auch vor Ablauf der Fristen ausgeführt werden, denn der Beschluss gilt, bis ein Gericht ihn aufhebt.') &&
				r.kasten.includes('Halten Sie im Protokoll fest, warum es eilt.'),
			`Der Satz zu dem, was eilt, fehlt: ${r.kasten.slice(0, 3000)}`
		);
		behaupte(r.kasten.includes('fragen Sie bei der Schlichtungsbehörde am Ort der Liegenschaft nach. Welche Stelle das ist, sagt Ihnen die Gemeinde'), 'Die Schlichtungsbehörde fehlt in der Kurzform');
		return 'angenommen; an den Wertquoten verfehlt; wo es nicht eilt';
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
