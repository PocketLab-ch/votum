<script lang="ts">
	/**
	 * Was die Gemeinschaft hinterlegt hat, an der Frage, zu der es gehört
	 * (Auftraggeber, 28.08.2026, Migration 101; Bestimmung zur Einlage,
	 * Migration 193). Eine Komponente für die Erfordernisseite und den Finder
	 * `/quorum` (Erhebung Nr 8, K3 Block F), damit beide denselben Wortlaut
	 * zeigen; die Daten kommen aus `hinterlegtAnDerFrage`.
	 *
	 * **Mit Ausnahme** (Codeprüfung F4c Block 1, Befund 1; Lesart L6): Unter
	 * «Nach dem Gesetz» rechnet die eigene Schranke das qualifizierte Mehr;
	 * Quoren, Nutzungsrechte und die übrigen Bestimmungen mit eigener Antwort
	 * gehören dorthin (`SELBST_HILFE`, Fassung 2026-11-05). Ohne Ausnahme schickte
	 * der Satz sie zum milderen Mehr; «eine eigene Antwort» allein hätte auch die
	 * gewöhnliche Bestimmung weggeschickt (Laien- und Fachprüfung, Nachtrag N-1).
	 *
	 * **Ab der Fassung 2026-11-28 auch die Rücknahme** (Codeprüfung Auftrag D, M1): Sie war bis dahin
	 * über die Antwort zu den Quoren ausgenommen und hat jetzt eine eigene Antwort; ihre Folgefrage lässt
	 * die Übertragung aus dem Begründungsakt bei der Zustimmung aller. Ohne den Zusatz schickte der Kasten
	 * sie zur eigenen Schranke, unter «Nach dem Gesetz» zum qualifizierten Mehr. Ältere Fassungen haben die
	 * Antwort nicht und zeigen den Satz wie bisher.
	 *
	 * **Gezeigt, nicht gesetzt**: Entschieden wird an der Frage, nicht im
	 * Formular der Gemeinschaft. Eine Antwort, die niemand getroffen hat, stünde
	 * später im Protokoll, als hätte sie jemand getroffen. Ob ein Antrag über der
	 * Grenze zur Einlage liegt, steht im Antrag, nicht in einem Feld.
	 */
	import type { HinterlegtAnDerFrage } from '#lib/domain/fondsgrenze.js';

	let {
		hinterlegt,
		frage
	}: { hinterlegt: HinterlegtAnDerFrage; frage: { id: string; antworten: { id: string }[] } } = $props();
</script>

{#if hinterlegt.aenderungsschranke && frage.antworten.some((a) => a.id === 'f3-1-selbst')}
	<p class="meldung hinweis">
		Diese Gemeinschaft hat hinterlegt: <strong>Das Reglement verlangt für seine eigene
		Änderung Einstimmigkeit</strong>{#if hinterlegt.aenderungsschranke.fundstelle}
			({hinterlegt.aenderungsschranke.fundstelle}){/if}. Geht es um eine Änderung des Reglements,
		ist das die zutreffende Antwort, auch bei einer gewöhnlichen Bestimmung. Ausgenommen sind nur
		die Bestimmungen, die die Hilfe an dieser Antwort nennt{#if frage.antworten.some((a) => a.id === 'f3-1-ruecknahme')},
			und die Rücknahme einer Übertragung an die Bewirtschaftung: Dafür wählen Sie «Eine Übertragung
			an die Bewirtschaftung zurücknehmen …». Schickt deren Folgefrage Sie hierher zurück, gilt die
			hinterlegte Antwort{/if}.
	</p>
{/if}
{#if hinterlegt.fondsgrenze && frage.id === hinterlegt.fondsgrenze.frage}
	<p class="meldung hinweis">{hinterlegt.fondsgrenze.satz}</p>
{/if}
{#if hinterlegt.fondsgrenzeSchranke && frage.id === hinterlegt.fondsgrenzeSchranke.frage}
	<p class="meldung hinweis">{hinterlegt.fondsgrenzeSchranke.satz}</p>
{/if}

<style>
	/* Wie `.meldung.hinweis` der Erfordernisseite: kein Fehler, sondern eine Folge, die man kennen muss. */
	.meldung {
		padding: 0.75rem 1rem;
		border-radius: var(--radius);
		border: 1px solid var(--linie);
		max-width: 46rem;
		margin: 1rem 0;
	}

	.meldung.hinweis {
		background: color-mix(in srgb, var(--warnung) 10%, transparent);
		border-color: color-mix(in srgb, var(--warnung) 45%, var(--linie));
	}
</style>
