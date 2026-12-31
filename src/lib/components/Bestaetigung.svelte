<script lang="ts">
	/**
	 * «Zuerst bestätigen, dass Sie es sind», vor Schritten, die etwas freigeben
	 * (Entscheide 0103 und 0109). Die Seite braucht dazu die Aktion `ausweisen` und in den
	 * Seitendaten die Angaben aus `holeBestaetigungslage`.
	 */
	import type { Snippet } from 'svelte';
	import type { Bestaetigungslage } from '#lib/domain/bestaetigung.js';

	let {
		lage,
		seite,
		stufe = 2,
		children
	}: {
		lage: Bestaetigungslage;
		/** Wohin die zentrale Anmeldung zurückführt; `BESTAETIGUNGSSEITEN` nennt die möglichen. */
		seite: string;
		/** Die Überschriftenstufe an dieser Stelle der Seite. */
		stufe?: 2 | 4;
		/** Wovor bestätigt wird, als Absatz. */
		children: Snippet;
	} = $props();
</script>

<section class="bestaetigung" aria-labelledby="bestaetigung-titel">
	<svelte:element this={`h${stufe}`} class="titel" id="bestaetigung-titel">Zuerst bestätigen, dass Sie es sind</svelte:element>
	<p>{@render children()}</p>
	{#if lage.ausgang === 'gescheitert'}
		<p class="warnung" role="alert">
			Die Bestätigung über die zentrale Anmeldung hat nicht geklappt. Melden Sie sich dort mit
			Ihrem eigenen Zugang neu an.
		</p>
	{:else if lage.ausgang === 'nicht_erreichbar'}
		<p class="warnung" role="alert">Die zentrale Anmeldung ist gerade nicht erreichbar.</p>
	{/if}
	{#if lage.mitKennwort}
		<form method="POST" action="?/ausweisen" class="formular">
			<label>
				Ihr eigenes Kennwort
				<input type="password" name="eigenes" required autocomplete="current-password" />
			</label>
			<button type="submit" class="haupt">Bestätigen</button>
		</form>
	{/if}
	{#if lage.mitAuthentik}
		<p>
			<a class="knopfartig" href="/anmelden/authentik?bestaetigen&weiter={encodeURIComponent(seite)}" data-sveltekit-reload>
				Mit Authentik bestätigen
			</a>
		</p>
	{/if}
</section>

<style>
	.bestaetigung {
		border: 1px solid var(--linie);
		border-radius: var(--radius);
		padding: 0.7rem 0.9rem;
		margin: 0 0 1rem;
		max-width: 40rem;
		background: var(--flaeche);
	}

	.titel {
		margin: 0 0 0.4rem;
	}

	.bestaetigung p {
		margin: 0 0 0.6rem;
	}

	.formular {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.formular label {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		width: 100%;
		font-size: 0.92rem;
	}

	.bestaetigung .warnung {
		color: var(--warnung);
	}
</style>
