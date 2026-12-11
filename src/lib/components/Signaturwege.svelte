<script lang="ts">
	import { aufgeklappt } from '#lib/felder.js';

	/**
	 * Was über das Unterschreiben eines Protokolls gilt — an **einer** Stelle.
	 *
	 * **Warum eine Komponente und nicht zwei Absätze.** Dieselbe Aussage stand auf
	 * der Versammlungs- und auf der Verbundseite, jede für sich formuliert. Am
	 * 22.08.2026 fiel auf, dass sie auseinandergelaufen waren: Hier hiess es
	 * pauschal «FES prüft der Bund nicht», daneben stand im Code-Kommentar das
	 * Richtige. Wer zwei Fassungen pflegt, pflegt irgendwann nur noch eine.
	 *
	 * **Die Grenzen des Validators verlaufen nicht dort, wo man sie vermutet.**
	 * Seine Anleitung (validator.admin.ch/instructions, gerendert 26.11.2026,
	 * `docs/proben.md`, «(c3b3)») bestätigt qualifizierte Signaturen mit
	 * qualifiziertem Zeitstempel von Anbietern, die in der Schweiz anerkannt sind,
	 * und geregelte elektronische Siegel («or a regulated electronic seal»);
	 * «SES, AES and signatures from foreign or private Swiss providers cannot be
	 * verified in full». Zu Kosten sagt sie nichts, und die frühere Seite des BIT
	 * gibt es nicht mehr (26.11.2026); die Angabe zu Kosten und die FES der Swiss Government
	 * PKI fielen deshalb weg (Block c3b4, Codeprüfung c3b3 M2, Fachfrage C3B4-F-8-1).
	 *
	 * **Deshalb steht die Rechtsordnung als eigener Absatz da.** Skribble signiert
	 * über Swisscom wahlweise nach ZertES oder nach eIDAS — das ist ein Klick, und
	 * wer ihn falsch setzt, hält eine Signatur in der Hand, die der Validator nicht
	 * vollständig prüft und die das Gesetz der Unterschrift nicht gleichstellt. Das ist der wahrscheinlichste Weg, hier etwas falsch zu machen, und
	 * er kostet nichts ausser Wissen.
	 *
	 * Bewusst ohne «gerichtsfest» oder «rechtssicher»: Für dieses Protokoll
	 * nennt das Gesetz keine Form (ZGB Art. 712n Abs. 2), und es gibt keine
	 * Beweisregel, nur freie Würdigung (ZPO Art. 157). Dass die Unterschrift nicht
	 * nötig sei, ist aber umstritten (Rz. 124 ad Art. 712n), und eine Signatur nach
	 * eIDAS ist der eigenhändigen Unterschrift nicht gleichgestellt (OR Art. 14
	 * Abs. 2bis; Fachfrage C3B4-F-8-2).
	 */
	let { offen = false }: { offen?: boolean } = $props();
</script>

<details class="signaturwege" {...aufgeklappt(offen)}>
	<summary>Das Protokoll unterschreiben lassen</summary>
	<p>
		Das Gesetz nennt für dieses Protokoll keine Form. Ein Teil der Gerichte und der Lehre
		verlangt trotzdem die Unterschrift der Sitzungsleitung und der Protokollführung. Der
		Standardkommentar hält sie für vernünftig (SVIT-Kommentar Rz. 124 ad Art. 712n). Für eine
		Anmerkung im Grundbuch braucht es in aller Regel ein unterzeichnetes Protokoll (Rz. 110a).
		Verlangt es Ihr Reglement, sollte dort auch stehen, wie unterschrieben wird.
	</p>
	<p>
		<strong>Elektronisch:</strong> Prüfen lässt sich beim Bund, auf
		<a href="https://www.validator.admin.ch" target="_blank" rel="noopener noreferrer"
			>validator.admin.ch</a
		>, eine qualifizierte Signatur (QES) mit qualifiziertem Zeitstempel eines in der Schweiz
		anerkannten Anbieters. Ebenso prüft er ein geregeltes elektronisches Siegel; es ersetzt die
		Unterschrift der Sitzungsleitung und der Protokollführung nicht. Einfache und fortgeschrittene Signaturen und solche ausländischer
		Anbieter kann er nach eigener Angabe nicht vollständig prüfen; dort bleibt der Bericht
		des Anbieters.
	</p>
	<p>
		<strong>Achten Sie auf die Rechtsordnung.</strong> Dienste wie Skribble signieren wahlweise
		nach Schweizer Recht (ZertES) oder nach EU-Recht (eIDAS). Wählen Sie ZertES. Nur eine solche
		Signatur stellt das Gesetz der eigenhändigen Unterschrift gleich (OR Art. 14 Abs. 2bis), und
		nur sie bestätigt der Validator. Ob eine Signatur nach eIDAS für das Protokoll genügt, ist
		nicht geklärt.
	</p>
	<p>
		<strong>Auf Papier:</strong> ausdrucken, unterschreiben, ablegen. Aufzubewahren, solange
		das Stockwerkeigentum besteht — nicht zehn Jahre. Bewahren Sie auch neben der
		elektronischen Fassung einen Ausdruck auf, möglichst von Hand unterschrieben. Der
		Standardkommentar empfiehlt ihn auf jeden Fall, auch wenn Ihr Reglement die rein
		elektronische Fassung erlaubt (SVIT-Kommentar Rz. 123, 141 ad Art. 712n). Der Ausdruck
		bleibt auch lesbar, wenn Zertifikate längst abgelaufen sind.
	</p>
</details>

<style>
	.signaturwege {
		margin-top: 0.75rem;
	}

	/*
	 * **Kein `display: flex` auf dem `summary`** — das nähme ihm sein Dreieck, und
	 * der Satz sähe aus wie ein Satz (docs/gestaltung.md, «Die Anleitung steht
	 * dort, wo die Frage entsteht»). Die Fingergrösse kommt über `padding`.
	 */
	.signaturwege summary {
		cursor: pointer;
		font-size: 0.9rem;
		min-height: var(--ziel-min);
		padding: 0.7rem 0;
	}

	.signaturwege p {
		color: var(--text-leise);
		font-size: 0.9rem;
		max-width: 62ch;
	}
</style>
