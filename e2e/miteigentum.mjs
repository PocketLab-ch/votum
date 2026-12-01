/**
 * Miteigentum als Art der Gemeinschaft, durch die Masken (Entscheid 0066,
 * Migration 199; K3, Block A, N6).
 *
 * **Was hier festgenagelt wird:** der Weg, den die Datenbanktests nicht sehen,
 * vom Formularfeld bis zur Feststellung.
 *
 *   1. Das Feld «Stockwerkeigentum oder Miteigentum?» schickt seinen Wert, und
 *      die Angabenseite zeigt ihn danach gewählt (Vorgabe Stockwerkeigentum).
 *   2. Die Maske «Beschlussfähigkeit» spricht von der Ordnung und nimmt eine
 *      Regel an, die beim Stockwerkeigentum abgewiesen würde (ohne Anteile,
 *      Mindestzahl 1).
 *   3. Der Rechner nennt danach die Ordnung als Grundlage, nicht Art. 712p, und
 *      fragt nach Miteigentümern (die Rechnung selbst hält
 *      `tests/db/miteigentum.test.ts`).
 *   4. «In jedem Fall beschlussfähig» für die zweite Versammlung: Die Wahl
 *      blendet die Zahlenfelder aus, und die Regel steht danach da
 *      (Fachprüfung 19.11.2026, MF-6).
 *   5. Gegenprobe: Eine mildere Regel wird bei einer Gemeinschaft im
 *      Stockwerkeigentum abgewiesen. Geprüft wird die Absage selbst, nicht
 *      der Seitentext: «erleichtern» steht dort immer in der Einleitung, und
 *      die erste Fassung schickte wegen `min=2` und leerer Anteilsfelder gar
 *      nicht ab (Codeprüfung zu N6, C-8). Deshalb Anteile 1/2, Mindestzahl 2
 *      und ein Kopfanteil von einem Drittel, den der Browser annimmt und der
 *      Kern abweist.
 *
 * Aufruf: `node e2e/miteigentum.mjs`
 */
import { playwrightPfad } from './playwright-pfad.mjs';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { rueckfragenBestaetigen } from './rueckfrage.mjs';
import { warteNachNavigation } from './bereit.mjs';
import { zugang } from './zugang.mjs';

const PLAYWRIGHT_PFAD = playwrightPfad();
const ZIEL = process.env.ZIEL ?? 'http://127.0.0.1:3100';
const BENUTZER = process.env.BENUTZER ?? 'pruefer';
const KENNWORT = zugang('KENNWORT');
const AUFNAHMEN = process.env.AUFNAHMEN ?? '/tmp/e2e-miteigentum';

const require = createRequire(import.meta.url);
const { chromium } = require(PLAYWRIGHT_PFAD);
const LAUF = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
// «Prüflauf» im Namen: Daran erkennt `scripts/testdaten-entfernen.sql` die Anlagen.
const HALLE = `Halle Prüflauf ${LAUF}`;
const HAUS = `Haus Prüflauf ${LAUF}`;

let nr = 0;
const fehler = [];

function behaupte(bedingung, text) {
	if (!bedingung) throw new Error(text);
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
			.screenshot({ path: `${AUFNAHMEN}/fehler-${String(nr).padStart(2, '0')}.png` })
			.catch(() => {});
	}
}

await mkdir(AUFNAHMEN, { recursive: true });
const browser = await chromium.launch();
const seite = await browser.newPage({ viewport: { width: 1440, height: 1900 } });
warteNachNavigation(seite);
await rueckfragenBestaetigen(seite);

async function abschicken(knopf) {
	const [antwort] = await Promise.all([
		seite
			.waitForResponse((r) => r.request().method() === 'POST', { timeout: 30000 })
			.catch(() => null),
		knopf.click()
	]);
	await seite.waitForLoadState('domcontentloaded');
	await seite.waitForTimeout(250);
	return antwort;
}

async function gehe(pfad) {
	await seite.goto(`${ZIEL}${pfad}`, { waitUntil: 'load' });
	await seite.waitForTimeout(250);
}

/**
 * Legt die Halle (Miteigentum) oder das Haus (Stockwerkeigentum) über die Maske
 * an und gibt die Kennung zurück. Der Name als Konstante je Fall, damit die
 * Probe `tests/waechter/testdatennamen.test.ts` ihn lesen kann.
 */
async function lege(art) {
	await gehe('/gemeinschaften/neu');
	if (art === 'miteigentum') await seite.fill('input[name="name"]', HALLE);
	else await seite.fill('input[name="name"]', HAUS);
	const name = art === 'miteigentum' ? HALLE : HAUS;
	await seite.fill('input[name="quotaDenominator"]', '1000');
	await seite.locator('input[name="headCountMode"][value="per_owner"]').check();
	await seite.locator(`input[name="gemeinschaftsart"][value="${art}"]`).check();
	await abschicken(seite.locator('main button[type="submit"]').first());
	const id = seite.url().split('/gemeinschaften/')[1]?.split(/[/?#]/)[0];
	behaupte(id && id !== 'neu', `${name} nicht angelegt, Adresse steht auf ${seite.url()}`);
	return id;
}

/** Trägt die Regel der Ordnung ein: die Hälfte, ohne Anteile, Mindestzahl 1. */
async function trageEin(id) {
	await gehe(`/gemeinschaften/${id}/beschlussfaehigkeit`);
	await seite.fill('input[name="kopfZaehler"]', '1');
	await seite.fill('input[name="kopfNenner"]', '2');
	await seite.fill('input[name="mindestens"]', '1');
	await seite.fill('input[name="fundstelle"]', 'Art. 18 lit. d');
	await abschicken(seite.locator('form[action="?/hinterlegen"] button[type="submit"]'));
	return (await seite.locator('main').innerText()).replace(/\s+/g, ' ');
}

/**
 * Eine Erleichterung, die der Browser abschickt: ein Drittel der Köpfe an der
 * ersten Versammlung, Anteile 1/2, Mindestzahl 2. Gibt die Absage zurück, leer
 * ohne Absage, und ob überhaupt eine Anfrage hinausging.
 */
async function trageErleichterungEin(id) {
	await gehe(`/gemeinschaften/${id}/beschlussfaehigkeit`);
	await seite.fill('input[name="kopfZaehler"]', '1');
	await seite.fill('input[name="kopfNenner"]', '3');
	await seite.fill('input[name="mindestens"]', '2');
	await seite.fill('input[name="quotenZaehler"]', '1');
	await seite.fill('input[name="quotenNenner"]', '2');
	await seite.fill('input[name="fundstelle"]', 'Reglement Ziff. 8.1');
	const antwort = await abschicken(seite.locator('form[action="?/hinterlegen"] button[type="submit"]'));
	const absage = seite.locator('[role="alert"]');
	const text = (await absage.count()) > 0 ? (await absage.first().innerText()).replace(/\s+/g, ' ') : '';
	return { gesendet: antwort !== null, absage: text };
}

try {
	let halle;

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

	await schritt('Die Halle als Miteigentum anlegen, die Angaben zeigen die Wahl', async () => {
		halle = await lege('miteigentum');
		await gehe(`/gemeinschaften/${halle}/angaben`);
		const gewaehlt = await seite
			.locator('input[name="gemeinschaftsart"][value="miteigentum"]')
			.isChecked();
		behaupte(gewaehlt, 'Die Angabenseite zeigt Miteigentum nicht gewählt');
		return halle;
	});

	await schritt('Die Maske spricht von der Ordnung und nimmt die mildere Regel an', async () => {
		await gehe(`/gemeinschaften/${halle}/beschlussfaehigkeit`);
		const titel = await seite.locator('h1').innerText();
		behaupte(/nach der Ordnung/.test(titel), `Titel: «${titel}»`);
		// Die Wahl steht auf «Mindestzahl», bevor jemand etwas tut.
		behaupte(
			await seite.locator('input[name="inJedemFall"][value="false"]').isChecked(),
			'Die Wahl «Mindestzahl» ist nicht angekreuzt'
		);
		const text = await trageEin(halle);
		// Die Bestätigung erscheint als Meldung ausserhalb von `main`.
		const meldung = (await seite.locator('[role="status"]').allInnerTexts()).join(' ');
		behaupte(/Regel hinterlegt/.test(meldung), `Keine Bestätigung: «${meldung.slice(0, 300)}»`);
		behaupte(/mindestens aber 1\. Fundstelle: Art\. 18 lit\. d/.test(text), 'Die eingetragene Regel steht nicht da');
	});

	await schritt('Der Rechner rechnet nach der Ordnung', async () => {
		// Ohne erfasste Eigentümer nennt der Rechner nur das; Grundlage und
		// Beschriftung zeigen trotzdem, nach welcher Regel er rechnet.
		await gehe(`/gemeinschaften/${halle}/beschlussfaehigkeit?art=erste`);
		const text = (await seite.locator('main').innerText()).replace(/\s+/g, ' ');
		behaupte(/Miteigentümer anwesend oder vertreten/.test(text), `Beschriftung fehlt: «${text.slice(0, 300)}»`);
		const grund = (await seite.locator('article.feststellung').innerText()).replace(/\s+/g, ' ');
		behaupte(!/712p/.test(grund), `Art. 712p genannt: «${grund}»`);
		behaupte(/Ordnung dieser Gemeinschaft \(Art\. 18 lit\. d\)/.test(grund), `Grundlage fehlt: «${grund}»`);
	});

	await schritt('«In jedem Fall beschlussfähig» für die zweite Versammlung', async () => {
		await gehe(`/gemeinschaften/${halle}/beschlussfaehigkeit`);
		await seite.locator('select[name="art"]').selectOption('zweite');
		await seite.locator('input[name="inJedemFall"][value="true"]').check();
		behaupte((await seite.locator('input[name="kopfZaehler"]').count()) === 0, 'Die Zahlenfelder stehen noch da');
		await seite.fill('input[name="fundstelle"]', 'Art. 18 lit. d');
		await abschicken(seite.locator('form[action="?/hinterlegen"] button[type="submit"]'));
		const text = (await seite.locator('main').innerText()).replace(/\s+/g, ' ');
		behaupte(
			/In jedem Fall beschlussfähig, gleich wie viele Miteigentümer anwesend oder vertreten sind\. Fundstelle: Art\. 18 lit\. d/.test(text),
			`Die Regel steht nicht da: «${text.slice(0, 400)}»`
		);
	});

	await schritt('Gegenprobe: Stockwerkeigentum weist eine mildere Regel ab', async () => {
		const haus = await lege('stockwerkeigentum');
		const { gesendet, absage } = await trageErleichterungEin(haus);
		behaupte(gesendet, 'Der Browser hat das Formular nicht abgeschickt');
		behaupte(/erschweren, nicht erleichtern/.test(absage), `Keine Absage: «${absage}»`);
		return 'abgewiesen';
	});

	await seite.screenshot({ path: `${AUFNAHMEN}/halle.png` });
} finally {
	await browser.close();
}

if (fehler.length > 0) {
	console.log(`\n${fehler.length} Befunde:`);
	for (const f of fehler) console.log(`- ${f}`);
	process.exit(1);
}
console.log('\nAlles grün.');
