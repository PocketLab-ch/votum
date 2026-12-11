/**
 * Durchstich: mehrere säumige Eigentümer, je Klage ein Folgeantrag (Karte `k-prozessfuehrung`, Sätze
 * `MEHRERE_SAEUMIGE` und `MEHRERE_SAEUMIGE_VOTUM` in `src/lib/rules/quorum-2026-12-09.ts`; Handbuch
 * `docs/versammlung-fuehren.md`, «Mehrere säumige Eigentümer»). Bis hierher war der Weg nur am Code nachgesehen.
 *
 * **Der Weg.** Fünf Eigentümer zu je 200 von 1000: Amuster und Bmuster sind säumig, Cmuster, Dmuster und Emuster
 * nicht. Cmuster kommt nicht selbst, sie hat Amuster eine Vollmacht gegeben. Ein angekündigtes Traktandum
 * «Bewirtschaftung zur Prozessführung ermächtigen» (`k-prozessfuehrung`, hier mit dem einfachen Mehr, damit die Zahl
 * der Stimmen nicht von den Wertquoten abhängt). Vor der ersten Abstimmung legt die Leitung zwei Folgeanträge an, je
 * Klage einen, den ersten über «Gegenantrag» unter «Jetzt möglich», den zweiten über «Eine weitere Sache aufnehmen»
 * (Block c3b4), setzt je den Ausstand am aufgerufenen Folgeantrag und stimmt nur über sie ab:
 *
 *   1. Beide Folgeanträge lassen sich anlegen, solange über den angekündigten nicht abgestimmt wird
 *      (`taugtAlsGrundantrag`).
 *   2. Der Ausstand gilt je Folgeantrag: Bei der Klage gegen Amuster stimmt er nicht mit, bei der gegen Bmuster schon;
 *      umgekehrt Bmuster.
 *   3. Die Vollmacht von Cmuster an Amuster ruht bei der Klage gegen Amuster (die Seite sagt es vorher, die
 *      Auszählung nennt «war nur über … vertreten») und gilt bei der Klage gegen Bmuster
 *      (`ruhendeVertretungenBei`).
 *   4. Ist der erste Folgeantrag angenommen und der zweite noch offen, lässt sich der angekündigte nicht
 *      zurückziehen (`hindernisFuerRueckzug`); das Protokoll nennt ihn nach beiden Annahmen gegenstandslos
 *      (`folgeantraegeAngenommenSatz`).
 *
 * **Nur gegen den Dev-Stapel**, mit eigener Gemeinschaft je Lauf:
 *
 *     node e2e/saeumige-folgeantraege.mjs
 *
 * Das Kennwort kommt aus `KENNWORT`, ohne Vorgabe (`e2e/zugang.mjs`); die Ablage nennt die Betriebsdoku.
 * Die Namen beginnen mit «Prüflauf»; `scripts/testdaten-entfernen.sql` nimmt sie mit. Alle Namen sind erfunden.
 */
import { playwrightPfad } from './playwright-pfad.mjs';
import { createRequire } from 'node:module';
import { appendFile, mkdir } from 'node:fs/promises';
import { rueckfragenBestaetigen } from './rueckfrage.mjs';
import { nachAbsendung, nachladeWarter, abgefangen, ergebnisart } from './absendung.mjs';
import { warteNachNavigation } from './bereit.mjs';
import { zugang } from './zugang.mjs';
import { haupttext } from './haupttext.mjs';

const PLAYWRIGHT_PFAD = playwrightPfad();
const ZIEL = process.env.ZIEL ?? 'http://127.0.0.1:3100';
const BENUTZER = process.env.BENUTZER ?? 'pruefer';
const KENNWORT = zugang('KENNWORT');
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-saeumige-folgeantraege';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');

const NAME = `Prüflauf Säumige Folgeanträge ${LAUF}`;
const LEUTE = ['Amuster', 'Bmuster', 'Cmuster', 'Dmuster', 'Emuster'].map((n) => `${n} ${LAUF}`);
const [AMUSTER, BMUSTER, CMUSTER, DMUSTER, EMUSTER] = LEUTE;
const QUOTEN = ['200', '200', '200', '200', '200'];

const GRUND = 'Bewirtschaftung zur Prozessführung ermächtigen';
const FOLGE_A = 'Klage gegen Amuster wegen Beitragsrückstand';
const FOLGE_B = 'Klage gegen Bmuster wegen Beitragsrückstand';

// ── Erwartete Wortlaute (Fundstelle in Klammern) ───────────────────────────

/** `ruhendInWorten` (domain/auszaehlung.ts), Zweig Ausstand. */
const WAR_NUR_UEBER = (vertreten, vertreter) => `«${vertreten}» war nur über ${vertreter} vertreten; wer im Ausstand ist, kann niemanden vertreten`;

/** `folgeantraegeAngenommenSatz` (domain/protokoll.ts). */
function gegenstandslos(liste) {
	const je = liste.map(([nr, titel]) => `${nr} «${titel}»`);
	const was = je.length === 1 ? `den Folgeantrag ${je[0]}` : `die Folgeanträge ${je.slice(0, -1).join(', ')} und ${je[je.length - 1]}`;
	return `Über diesen Antrag wurde nicht abgestimmt: Die Versammlung hat ${was} angenommen. Der ursprüngliche Antrag ist damit gegenstandslos.`;
}

// ── Werkzeug ───────────────────────────────────────────────────────────────

let nr = 0;
const fehler = [];

function behaupte(bedingung, text) {
	if (!bedingung) throw new Error(text);
}

const sauber = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

/*
 * `devalue` packt Aktionsantworten als `[ {…}, … ]`: Zahlen sind Indizes in dieselbe Liste
 * (wie `aktionsfelder` in `lesarten-l8-folgeantrag.mjs`).
 */
function aktionsfelder(rohtext) {
	let d;
	try {
		d = JSON.parse(rohtext);
	} catch {
		return null;
	}
	let roh = d?.data;
	if (typeof roh === 'string') {
		try {
			roh = JSON.parse(roh);
		} catch {
			return null;
		}
	}
	if (!Array.isArray(roh) || typeof roh[0] !== 'object' || roh[0] === null) {
		return typeof roh === 'object' && roh !== null ? roh : null;
	}
	const aufloesen = (v) => {
		if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < roh.length) {
			return v === 0 ? undefined : aufloesen(roh[v]);
		}
		if (Array.isArray(v)) return v.map(aufloesen);
		if (v && typeof v === 'object') {
			const o = {};
			for (const [k, x] of Object.entries(v)) o[k] = aufloesen(x);
			return o;
		}
		return v;
	};
	return aufloesen(roh[0]) ?? null;
}

/**
 * Ein Formular abschicken und warten. Gibt die Absage des Servers zurück (`{ art, text }`) oder `null`;
 * `streng` bricht bei einer Absage ab. Eine Absage über `fail()` kommt unter `use:enhance` als HTTP 200 mit
 * `type: 'failure'` (`absendung.mjs`).
 */
async function abschicken(knopf, { streng = true } = {}) {
	const nachladen = nachladeWarter(seite);
	const [antwort] = await Promise.all([
		seite.waitForResponse((r) => r.request().method() === 'POST', { timeout: 45000 }).catch(() => null),
		knopf.click()
	]);
	let absage = null;
	if (antwort && abgefangen(antwort)) {
		const art = await ergebnisart(antwort);
		if (art === 'failure' || art === 'error') {
			const rumpf = await antwort.text().catch(() => '');
			const felder = aktionsfelder(rumpf);
			absage = { art, text: sauber(felder?.fehler?.nachricht ?? felder?.nachricht ?? rumpf) };
		}
	} else if (antwort && antwort.status() >= 400) {
		absage = { art: String(antwort.status()), text: '' };
	}
	await nachAbsendung(seite, antwort, nachladen, 300);
	if (absage && streng) throw new Error(`Der Server wies das Formular ab (${absage.art}): ${absage.text.slice(0, 500)}`);
	return absage;
}

/** Was die Seite zeigte, für den Bericht; die Behauptungen stehen im Schritt. */
async function beleg(titel, text) {
	await appendFile(`${AUFNAHMEN}/belege.txt`, `\n=== ${titel} ===\n${text}\n`).catch(() => {});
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
	return sauber(`${haupt} ${quittungen}`);
}

async function waehleNachAnfang(auswahl, anfang) {
	const werte = await auswahl.locator('option').evaluateAll((os) =>
		os.map((o) => ({ wert: o.value, text: (o.textContent ?? '').trim() }))
	);
	const treffer = werte.find((o) => o.text.startsWith(anfang) && o.wert);
	behaupte(treffer, `Kein Eintrag beginnt mit «${anfang}»`);
	await auswahl.selectOption(treffer.wert);
}

/** Die Zeile im Baum der Leitung, am Titel verankert. */
function baumzeile(titel) {
	const muster = new RegExp(`^\\s*${esc(titel)}(\\s|$)`);
	return seite.locator('.baum li').filter({ has: seite.locator('.titel', { hasText: muster }) }).first();
}

let versammlung;

async function rufeAuf(titel) {
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const zeile = baumzeile(titel);
	behaupte(await zeile.count(), `«${titel}» steht nicht im Baum der Leitung`);
	const knopf = zeile.locator('form[action="?/aufrufen"] button[type="submit"]');
	// Fehlt der Knopf, ist das Traktandum schon aufgerufen.
	if (await knopf.count()) await abschicken(knopf.first());
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const jetzt = sauber(await seite.locator('li.jetzt, .jetzt').first().innerText());
	behaupte(jetzt.includes(titel), `Aufgerufen ist etwas anderes: ${jetzt.slice(0, 160)}`);
}

/** Die Nummer einer Zeile im Baum, etwa «1.1». */
async function nummer(titel) {
	return sauber(await baumzeile(titel).locator('.nr').innerText());
}

/** Am aufgerufenen Grundantrag mit «Gegenantrag» einen Folgeantrag aufnehmen. */
async function nimmFolgeantragAuf(grund, titel, wortlaut) {
	await rufeAuf(grund);
	const eingriffe = seite.locator('.eingriffe').first();
	const wort = eingriffe.locator('button.wort', { hasText: 'Gegenantrag' });
	behaupte(await wort.count(), `Am Grundantrag «${grund}» fehlt unter «Jetzt möglich» der «Gegenantrag»`);
	await wort.first().click();
	await seite.waitForTimeout(200);
	const form = eingriffe.locator('form[action="?/aufnehmen"]');
	behaupte(await form.count(), 'Im Feld «Gegenantrag» steht kein Aufnahmeformular');
	await form.locator('input[name="titel"]').fill(titel);
	await form.locator('textarea[name="antragswortlaut"]').fill(wortlaut);
	await form.locator('select[name="erfordernis"]').selectOption('k-prozessfuehrung');
	await abschicken(form.locator('button[type="submit"]').first());
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const zeile = baumzeile(titel);
	behaupte(await zeile.count(), `Der Folgeantrag «${titel}» steht nicht im Baum`);
	const titelText = sauber(await zeile.locator('.titel').innerText());
	behaupte(/Folgeantrag/.test(titelText), `Am Eintrag fehlt die Marke «Folgeantrag»: «${titelText}»`);
	const grundNr = await nummer(grund);
	const folgeNr = await nummer(titel);
	behaupte(
		new RegExp(`^${esc(grundNr)}\\.\\d+$`).test(folgeNr),
		`Der Folgeantrag ist kein Unterpunkt des Grundantrags: ${folgeNr} unter ${grundNr}`
	);
	return folgeNr;
}

/**
 * Denselben Folgeantrag über «Eine weitere Sache aufnehmen» als «Ein Folgeantrag zu einem angekündigten Antrag»
 * aufnehmen, den Weg, den `MEHRERE_SAEUMIGE_VOTUM` beschreibt (Block c3b4; bis hierher ging das Drehbuch nur über
 * «Gegenantrag», `docs/proben.md`, «(c3b2)»). Die Art wählt das Drehbuch ausdrücklich, weil dort «nicht angekündigt»
 * voreingestellt ist (`TraktandumAufnehmen.svelte`); das Mehr wird gleich beim Aufnehmen gewählt und darf nicht
 * vorbelegt sein.
 */
async function nimmFolgeantragUeberAufnahmeAuf(grund, titel, wortlaut) {
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const kasten = seite.locator('details', { has: seite.locator('summary', { hasText: 'Eine weitere Sache aufnehmen' }) }).first();
	behaupte(await kasten.count(), 'Auf der Leitungsseite fehlt «Eine weitere Sache aufnehmen»');
	const form = kasten.locator('form[action="?/aufnehmen"]');
	const spontanart = form.locator('select[name="spontanart"]');
	if (!(await spontanart.isVisible())) {
		await kasten.locator('summary', { hasText: 'Eine weitere Sache aufnehmen' }).first().click();
		await spontanart.waitFor({ state: 'visible', timeout: 5000 });
	}
	const arten = sauber((await spontanart.locator('option').allInnerTexts()).join(' | '));
	behaupte(
		arten.includes('Ein Folgeantrag zu einem angekündigten Antrag'),
		`Die Wahl «Ein Folgeantrag zu einem angekündigten Antrag» fehlt: ${arten.slice(0, 300)}`
	);
	await spontanart.selectOption('folgeantrag');
	const art = form.locator('select[name="art"]');
	await art.waitFor({ state: 'visible', timeout: 5000 });
	await art.selectOption('abstimmung');
	const grundantrag = form.locator('select[name="grundantrag"]');
	const optionen = grundantrag.locator('option');
	let wert = null;
	for (let i = 0; i < (await optionen.count()); i++) {
		const o = optionen.nth(i);
		if ((await o.innerText()).includes(grund)) wert = await o.getAttribute('value');
	}
	behaupte(wert, `«${grund}» steht nicht zur Wahl als angekündigter Antrag`);
	await grundantrag.selectOption(wert);
	await form.locator('input[name="titel"]').fill(titel);
	await form.locator('textarea[name="antragswortlaut"]').fill(wortlaut);
	// «dort wählen Sie auch das Mehr» (`MEHRERE_SAEUMIGE_VOTUM`): ohne Vorbelegung, Produktentscheid 08.10.2026.
	const erfordernis = form.locator('select[name="erfordernis"]').first();
	behaupte(await erfordernis.count(), 'Beim Aufnehmen fehlt das Feld für das Mehr');
	behaupte((await erfordernis.inputValue()) === '', 'Das Mehr ist beim Aufnehmen vorbelegt');
	await erfordernis.selectOption('k-prozessfuehrung');
	await abschicken(form.locator('button[type="submit"]').first());
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const zeile = baumzeile(titel);
	behaupte(await zeile.count(), `Der Folgeantrag «${titel}» steht nicht im Baum`);
	const titelText = sauber(await zeile.locator('.titel').innerText());
	behaupte(/Folgeantrag/.test(titelText), `Am Eintrag fehlt die Marke «Folgeantrag»: «${titelText}»`);
	const grundNr = await nummer(grund);
	const folgeNr = await nummer(titel);
	behaupte(
		new RegExp(`^${esc(grundNr)}\\.\\d+$`).test(folgeNr),
		`Der Folgeantrag ist kein Unterpunkt des Grundantrags: ${folgeNr} unter ${grundNr}`
	);
	return folgeNr;
}

/** Am aufgerufenen Traktandum den Ausstand für eine Partei erklären. */
async function erklaereAusstand(wer, grund) {
	await seite.locator('.eingriffe .wort', { hasText: 'Ausstand' }).first().click();
	await seite.waitForTimeout(150);
	const form = seite.locator('form[action="?/ausstand"]');
	await form.locator('input[type="search"]').fill(wer.split(' ')[0]);
	await seite.waitForTimeout(200);
	await form.locator('.wahlliste input[type="checkbox"]').first().check();
	await form.locator('input[name="grund"]').fill(grund);
	await abschicken(form.locator('button[type="submit"]'));
}

/** Die Erfassungstabelle aufklappen; gibt den Text ihrer Zeilen. */
async function erfassungstext() {
	await seite.evaluate(() => {
		document.querySelectorAll('details:has(form[action="?/erfassen"])').forEach((d) => (d.open = true));
	});
	await seite.waitForTimeout(100);
	const form = seite.locator('form[action="?/erfassen"]').first();
	behaupte(await form.count(), `Keine Stimmerfassung: ${(await seitentext()).slice(0, 300)}`);
	return sauber((await form.locator('tr').allInnerTexts()).join(' '));
}

/** Stimmen erfassen und nachmessen, dass sie ankamen. */
async function erfasse(stimmen) {
	const form = seite.locator('form[action="?/erfassen"]').first();
	const grund = form.locator('input[name="begruendung"]');
	if (await grund.count()) await grund.first().fill('Prüflauf: im Saal von Hand abgestimmt.');
	for (const [wer, wahl] of stimmen) {
		const radio = form.locator('tr', { hasText: wer }).first().locator(`input[type="radio"][value="${wahl}"]`).first();
		behaupte(await radio.count(), `In der Stimmerfassung fehlt die Zeile von ${wer}`);
		await radio.check();
	}
	await abschicken(form.locator('button[data-fokus="erfassen:alle"]').first());
	const n = stimmen.length;
	const text = await seitentext();
	behaupte(new RegExp(`${n} von ${n} haben abgestimmt`).test(text), `Die Erfassung kam nicht an: ${text.match(/\d+ von \d+ haben abgestimmt/)?.[0] ?? text.slice(0, 600)}`);
}

async function ergebniskarte(titel) {
	await gehe(`/versammlungen/${versammlung}/leitung`);
	const karte = seite
		.locator('article.ergebnis')
		.filter({ has: seite.locator('h4', { hasText: new RegExp(`^\\s*[\\d.]+\\s+${esc(titel)}(\\s|$)`) }) })
		.first();
	behaupte(await karte.count(), `Keine Ergebniskarte zu «${titel}»`);
	const ergebnis = { satz: sauber(await karte.locator('p.satz').innerText()), text: sauber(await karte.innerText()) };
	await beleg(`Ergebniskarte ${titel}`, ergebnis.text);
	return ergebnis;
}

async function oeffne() {
	await abschicken(seite.locator('form[action="?/oeffnen"] button[type="submit"]').first());
}

async function schliesse() {
	await abschicken(seite.locator('form[action="?/schliessen"] button[type="submit"]').first());
}

// ── Lauf ───────────────────────────────────────────────────────────────────

await mkdir(AUFNAHMEN, { recursive: true });
browser = await chromium.launch({ args: ['--no-sandbox'] });
const kontext = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
seite = await kontext.newPage();
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

console.log(`\nMehrere säumige Eigentümer, je Klage ein Folgeantrag: ${ZIEL}\n`);

try {
	let gemeinschaft;
	let nrA;
	let nrB;

	await schritt('Anmelden', async () => {
		await gehe('/anmelden');
		await seite.fill('input[name="username"]', BENUTZER);
		await seite.fill('input[name="kennwort"]', KENNWORT);
		await abschicken(seite.locator('main button[type="submit"]'));
		await seite.waitForURL((u) => !new URL(u).pathname.startsWith('/anmelden'), { timeout: 15000 }).catch(() => {});
		behaupte(!seite.url().includes('/anmelden'), 'Anmeldung fehlgeschlagen');
	});

	await schritt('Gemeinschaft mit fünf Eigentümern, einfaches Mehr für die Prozessführung', async () => {
		await gehe('/gemeinschaften/neu');
		await seite.fill('input[name="name"]', NAME);
		await seite.fill('input[name="quotaDenominator"]', '1000');
		await seite.locator('input[name="headCountMode"][value="per_owner"]').check();
		await abschicken(seite.locator('main button[type="submit"]').first());
		gemeinschaft = seite.url().split('/gemeinschaften/')[1]?.split(/[/?#]/)[0];
		behaupte(gemeinschaft && gemeinschaft !== 'neu', `Nicht angelegt: ${seite.url()}`);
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
		// L11 «Einfaches Mehr» (wie `drittes-ergebnis.mjs`): Die Zahl der Stimmen zählt, nicht die Wertquote.
		await gehe(`/gemeinschaften/${gemeinschaft}/lesarten`);
		await seite.locator('input[name="L11"][value="einfach"]').check();
		await abschicken(seite.locator('form[action="?/lesarten"] button[type="submit"]').first());
		behaupte(/Lesarten gespeichert\./.test(await seitentext()), 'Keine Quittung «Lesarten gespeichert»');
		return '5 mal 200 von 1000, L11 einfach';
	});

	await schritt('Versammlung mit dem angekündigten Traktandum, freigeben', async () => {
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
		await tf.locator('input[name="titel"]').fill(GRUND);
		await tf.locator('input[name="art"][value="abstimmung"]').check();
		await seite.waitForTimeout(200);
		await tf
			.locator('textarea[name="antragswortlaut"], input[name="antragswortlaut"]')
			.first()
			.fill('Die Bewirtschaftung wird ermächtigt, gegen die säumigen Eigentümer der Wohnungen 1 und 2 Klage auf Zahlung der Beiträge einzureichen.');
		await tf.locator('select[name="erfordernis"]').selectOption('k-prozessfuehrung');
		await abschicken(tf.locator('button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/freigabe`);
		await abschicken(seite.locator('form[action$="freigeben"] button[type="submit"]').first());
		behaupte(/Freigegeben\./.test(await seitentext()), `Nicht freigegeben: ${(await seitentext()).slice(0, 400)}`);
		return 'freigegeben';
	});

	await schritt('Eröffnen; Vollmacht von Cmuster an Amuster; vier Parteien anwesend', async () => {
		await gehe(`/versammlungen/${versammlung}`);
		await abschicken(seite.locator('form[action="?/eroeffnen"] button[type="submit"]').first());

		await gehe(`/versammlungen/${versammlung}/vollmachten`);
		const form = seite.locator('form[action="?/erfassen"]');
		behaupte(await form.count(), `Kein Erfassungsformular: ${(await seitentext()).slice(0, 250)}`);
		await form.locator('input[name="art"][value="eigentuemer"]').check();
		await seite.waitForTimeout(150);
		await waehleNachAnfang(form.locator('select[name="bevollmaechtigt"]'), 'Amuster');
		const cmuster = form.locator('ul.liste li', { hasText: 'Cmuster' }).first();
		behaupte(await cmuster.count(), `Cmuster steht nicht zur Auswahl: ${(await seitentext()).slice(0, 300)}`);
		await cmuster.locator('input[type="checkbox"][name="vertritt"]').check();
		await abschicken(form.locator('button[type="submit"]').first());
		// Erfassen überträgt nichts, erst die Bestätigung macht die Vollmacht wirksam.
		await gehe(`/versammlungen/${versammlung}/vollmachten`);
		const vorlegen = seite.locator('form[action="?/vorlegen"] button[type="submit"]');
		if (await vorlegen.count()) await abschicken(vorlegen.first());
		await gehe(`/versammlungen/${versammlung}/vollmachten`);
		const bestaetigen = seite.locator('form[action="?/bestaetigen"] button[type="submit"]:not([hidden])');
		behaupte(await bestaetigen.count(), `Nichts zu bestätigen: ${(await seitentext()).slice(0, 300)}`);
		await abschicken(bestaetigen.first());
		await gehe(`/versammlungen/${versammlung}/vollmachten`);
		const karte = seite.locator('article.vollmacht.wirksam', { hasText: CMUSTER }).first();
		behaupte(await karte.count(), `Die Vollmacht für Cmuster ist nicht wirksam: ${(await seitentext()).slice(0, 400)}`);

		// Cmuster bestätigt sich nicht selbst; sie ist über Amuster vertreten.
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
			}, CMUSTER);
			if (!marke) break;
			await abschicken(seite.locator('button[data-ziel="1"]').first());
		}
		await gehe(`/versammlungen/${versammlung}/anwesenheit`);
		const text = await seitentext();
		behaupte(/5 von 5|5 Parteien/.test(text), `Nicht alle fünf Parteien da: ${text.slice(0, 500)}`);
		return 'Amuster, Bmuster, Dmuster, Emuster selbst; Cmuster über Amuster';
	});

	await schritt('1. Zwei Folgeanträge vor der ersten Abstimmung, über «Gegenantrag» und «Eine weitere Sache aufnehmen» (taugtAlsGrundantrag)', async () => {
		nrA = await nimmFolgeantragAuf(GRUND, FOLGE_A, 'Die Bewirtschaftung wird ermächtigt, gegen Amuster Klage auf Zahlung der Beiträge einzureichen.');
		// Der zweite über «Eine weitere Sache aufnehmen» (Block c3b4): so beschreibt ihn `MEHRERE_SAEUMIGE_VOTUM`.
		nrB = await nimmFolgeantragUeberAufnahmeAuf(GRUND, FOLGE_B, 'Die Bewirtschaftung wird ermächtigt, gegen Bmuster Klage auf Zahlung der Beiträge einzureichen.');
		behaupte(nrA !== nrB, `Beide Folgeanträge tragen dieselbe Nummer: ${nrA}`);
		const text = await seitentext();
		behaupte(
			/Folgeanträge offen|Folgeantrag offen/.test(text),
			`Die Seite nennt die offenen Folgeanträge nicht: ${text.slice(0, 500)}`
		);
		return `${nrA} und ${nrB} unter dem angekündigten`;
	});

	await schritt('2a. Klage gegen Amuster aufgerufen, Amuster im Ausstand, Vollmacht von Cmuster ruht (Seite)', async () => {
		await rufeAuf(FOLGE_A);
		await erklaereAusstand(AMUSTER, 'Beklagter: Ausstand nach ZGB Art. 68.');
		const ruhend = seite.locator('p.ruhend');
		behaupte(await ruhend.count(), `Keine ruhende Vollmacht auf der Seite: ${(await seitentext()).slice(0, 700)}`);
		const satz = sauber(await ruhend.first().innerText());
		behaupte(/Cmuster/.test(satz) && /im Ausstand/.test(satz), `Der Satz zur ruhenden Vollmacht trägt die Namen nicht: ${satz}`);
		return satz.slice(0, 160);
	});

	await schritt('2b. Erfassung bei der Klage gegen Amuster: Amuster und Cmuster fehlen, Bmuster stimmt', async () => {
		await oeffne();
		const wen = await erfassungstext();
		behaupte(!/Amuster/.test(wen), `Amuster steht in der Erfassung: ${wen.slice(0, 400)}`);
		behaupte(!/Cmuster/.test(wen), `Cmuster steht in der Erfassung, obwohl ihre Vollmacht ruht: ${wen.slice(0, 400)}`);
		for (const wer of ['Bmuster', 'Dmuster', 'Emuster']) {
			behaupte(new RegExp(wer).test(wen), `${wer} fehlt in der Erfassung: ${wen.slice(0, 400)}`);
		}
		await erfasse([[BMUSTER, 'yes'], [DMUSTER, 'yes'], [EMUSTER, 'yes']]);
		await schliesse();
		return 'drei Stimmen erfasst';
	});

	await schritt(`3. Ergebnis der Klage gegen Amuster: angenommen, «war nur über» Amuster (ruhendeVertretungenBei)`, async () => {
		const k = await ergebniskarte(FOLGE_A);
		behaupte(k.satz.startsWith('Angenommen'), `Nicht angenommen: ${k.satz.slice(0, 300)}`);
		behaupte(k.text.includes(WAR_NUR_UEBER(CMUSTER, AMUSTER)), `Der Hinweis zur ruhenden Vollmacht fehlt: ${k.text.slice(0, 1800)}`);
		return k.satz.slice(0, 120);
	});

	await schritt('4a. Der angekündigte lässt sich nicht zurückziehen, solange ein Folgeantrag offen ist (hindernisFuerRueckzug)', async () => {
		await rufeAuf(GRUND);
		const eingriffe = seite.locator('.eingriffe').first();
		const wort = eingriffe.locator('.wort', { hasText: 'Zurückziehen' });
		behaupte(await wort.count(), `Unter «Jetzt möglich» fehlt «Zurückziehen»: ${sauber(await eingriffe.innerText()).slice(0, 400)}`);
		await wort.first().click();
		await seite.waitForTimeout(200);
		const text = sauber(await eingriffe.innerText());
		behaupte(
			text.includes(`An diesem Antrag hängt noch ein Folgeantrag: ${nrB} ${FOLGE_B}.`),
			`Die Absage nennt den offenen Folgeantrag nicht: ${text.slice(0, 600)}`
		);
		behaupte(
			(await eingriffe.locator('form[action="?/zurueckziehen"]').count()) === 0,
			'Das Formular zum Rückzug steht trotz offenem Folgeantrag da'
		);
		return 'Absage nennt ' + nrB;
	});

	await schritt('2c. Klage gegen Bmuster aufgerufen, Bmuster im Ausstand, die Vollmacht von Cmuster gilt', async () => {
		await rufeAuf(FOLGE_B);
		await erklaereAusstand(BMUSTER, 'Beklagter: Ausstand nach ZGB Art. 68.');
		const ruhende = seite.locator('p.ruhend');
		if (await ruhende.count()) {
			throw new Error(`Eine Vollmacht ruht, obwohl Amuster hier mitstimmt: ${sauber(await ruhende.first().innerText())}`);
		}
		await oeffne();
		const wen = await erfassungstext();
		behaupte(!/Bmuster/.test(wen), `Bmuster steht in der Erfassung: ${wen.slice(0, 400)}`);
		behaupte(/Amuster/.test(wen), `Amuster fehlt in der Erfassung der Klage gegen Bmuster: ${wen.slice(0, 400)}`);
		await beleg('Erfassung Klage gegen Bmuster', wen);
		return 'Amuster stimmt mit, Bmuster nicht';
	});

	await schritt('2d. Stimmen bei der Klage gegen Bmuster', async () => {
		const wen = await erfassungstext();
		const zeilen = [[AMUSTER, 'yes'], [DMUSTER, 'yes'], [EMUSTER, 'yes']];
		// Cmuster hat eine eigene Zeile, wenn Votum die Vertretung einzeln führt; sonst stimmt Amuster für sie mit.
		if (/Cmuster/.test(wen)) zeilen.push([CMUSTER, 'yes']);
		await erfasse(zeilen);
		await schliesse();
		return `${zeilen.length} Zeilen erfasst`;
	});

	await schritt('3b. Ergebnis der Klage gegen Bmuster: angenommen, Vollmacht von Cmuster gezählt, kein «war nur über»', async () => {
		const k = await ergebniskarte(FOLGE_B);
		behaupte(k.satz.startsWith('Angenommen'), `Nicht angenommen: ${k.satz.slice(0, 300)}`);
		behaupte(!/war nur über/.test(k.text), `Die Karte nennt eine ruhende Vollmacht, die hier gilt: ${k.text.slice(0, 1800)}`);
		// Köpfe je Eigentümer: Amuster, Cmuster (über Amuster), Dmuster, Emuster = 4 Ja; Bmuster steht nicht in der Zahl.
		behaupte(/4 Ja von 4/.test(k.text), `Nicht vier Ja von vier, die Vollmacht von Cmuster zählt nicht mit: ${k.text.slice(0, 1200)}`);
		return k.satz.slice(0, 120);
	});

	await schritt('4b. Das Protokoll nennt den angekündigten gegenstandslos (folgeantraegeAngenommenSatz)', async () => {
		await gehe(`/versammlungen/${versammlung}/protokoll`);
		const knopf = seite.locator('form[action="?/entwurf"] button[type="submit"]').first();
		behaupte(await knopf.count(), `Kein Knopf für den Entwurf: ${(await seitentext()).slice(0, 400)}`);
		await abschicken(knopf);
		const entwurf = sauber(await seite.locator('textarea[name="body"]').first().inputValue());
		await beleg('Protokollentwurf', entwurf);
		const erwartet = gegenstandslos([[nrA, FOLGE_A], [nrB, FOLGE_B]]);
		behaupte(entwurf.includes(erwartet), `Der Satz «gegenstandslos» fehlt oder weicht ab.\nErwartet: ${erwartet}\nEntwurf: ${entwurf.slice(0, 2500)}`);
		// `ruhendInWorten`, Protokollfassung (domain/auszaehlung.ts): ohne Fundstelle, als Feststellung.
		behaupte(
			entwurf.includes(`«${CMUSTER}» war nur über ${AMUSTER} vertreten; ${AMUSTER} durfte bei diesem Traktandum niemanden vertreten.`),
			`Das Protokoll nennt die ruhende Vollmacht bei der Klage gegen Amuster nicht: ${entwurf.slice(0, 1500)}`
		);
		// Und bei der Klage gegen Bmuster nicht: Der Satz steht genau einmal.
		behaupte(
			entwurf.split('war nur über').length === 2,
			`«war nur über» steht ${entwurf.split('war nur über').length - 1}-mal im Protokoll, erwartet einmal`
		);
		return 'beide Folgeanträge genannt';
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
