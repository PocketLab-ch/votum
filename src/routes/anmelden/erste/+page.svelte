<script lang="ts">
	let { data, form } = $props();
	let laeuft = $state(false);
</script>

<svelte:head><title>Erste Anmeldung — Votum</title></svelte:head>

<div class="mitte">
	<h1>Erste Anmeldung</h1>

	{#if form?.fehler}
		<p class="fehler" role="alert">{form.fehler}</p>
	{/if}

	<p>
		Sie sind bei Authentik als <strong>{data.benutzername}</strong> angemeldet, aber noch mit keinem
		Konto in Votum verbunden.
	</p>

	<!-- Ein zweiter Klick fände den Code schon eingelöst und meldete eine Absage. -->
	<form
		method="POST"
		onsubmit={() => {
			laeuft = true;
		}}
	>
		<label>
			Einmalcode von der Verwaltung
			<input
				name="code"
				required
				autocomplete="off"
				autocapitalize="characters"
				spellcheck="false"
				maxlength="40"
			/>
		</label>
		<button type="submit" disabled={laeuft}>{laeuft ? 'Wird geprüft …' : 'Konto verbinden'}</button>
	</form>

	<p class="hinweis">
		Den Code brauchen Sie nur dieses eine Mal. Haben Sie keinen, melden Sie sich bei der Verwaltung:
		Sie entscheidet, wer hier ein Konto hat.
	</p>
	<p class="hinweis"><a href="/anmelden">Zurück zur Anmeldung</a></p>
</div>

<style>
	.mitte {
		max-width: 24rem;
		margin: 2rem auto;
	}

	form {
		display: grid;
		gap: 1rem;
		margin-top: 1.5rem;
	}

	label {
		display: grid;
		gap: 0.375rem;
		color: var(--text-leise);
	}

	input {
		min-height: var(--ziel-min);
		padding: 0 0.75rem;
		border: 1px solid var(--linie);
		border-radius: var(--radius);
		background: var(--flaeche);
		color: var(--text);
		letter-spacing: 0.08em;
	}

	button {
		background: var(--akzent);
		color: var(--akzent-text);
		border-color: var(--akzent);
		font-weight: 600;
	}

	button:hover:not(:disabled) {
		filter: brightness(1.1);
	}

	button:disabled {
		opacity: 0.6;
		cursor: progress;
	}

	.fehler {
		padding: 0.75rem 1rem;
		border: 1px solid var(--fehler);
		border-radius: var(--radius);
		color: var(--fehler);
		background: color-mix(in srgb, var(--fehler) 8%, transparent);
	}

	.hinweis {
		margin-top: 1.25rem;
		color: var(--text-leise);
		font-size: 0.9rem;
	}
</style>
