<script lang="ts">
	/**
	 * Die Lesarten der Gemeinschaft als Formular (Migration 169).
	 *
	 * **Eine Komponente für zwei Seiten:** die Reglementsseite der Verwaltung und
	 * die eigene Seite `…/lesarten`, auf der auch die Sitzungsleitung umstellen
	 * kann, wenn die Gemeinschaft es erlaubt. Frage, Wahlen und Begründung kommen
	 * aus dem Katalog (`domain/lesarten.ts`), damit der Wortlaut nur einmal steht.
	 * Jede Seite hat ihre eigene Aktion; beide rufen `speichereLesarten`.
	 *
	 * **Bei Miteigentum stehen L9, L13 und die Lesarten zum Mehr fest** (Entscheid
	 * 0067, Migration 201; `LESARTEN_FEST_IM_MITEIGENTUM`):
	 * Statt der Knöpfe steht die feste Wahl mit dem Satz, warum und was gilt,
	 * wenn die Ordnung anders zählt. Ohne Knopf schickt das Formular nichts
	 * für sie mit, die Wahl bleibt also, wie sie ist.
	 */
	import { enhance } from '$app/forms';
	import { absenden } from '#lib/absenden.js';
	import { angekreuzt } from '#lib/felder.js';
	import { zeitpunktLang } from '#lib/domain/datum.js';
	import { rolleInWorten, type Rolle } from '#lib/domain/rollen.js';
	import {
		LESARTEN_FEST_IM_MITEIGENTUM,
		lesartenImMiteigentum,
		type Lesart,
		type Lesartenwahl
	} from '#lib/domain/lesarten.js';

	let {
		lesarten,
		wahl,
		geaendert,
		darfUmstellen,
		miteigentum = false,
		miteigentumSatz = ''
	}: {
		lesarten: readonly Lesart[];
		wahl: Lesartenwahl;
		geaendert: Partial<Record<keyof Lesartenwahl, { durch: string; am: string; rolle: Rolle | null }>>;
		darfUmstellen: boolean;
		/** Die Gemeinschaft ist als Miteigentum erfasst. */
		miteigentum?: boolean;
		/** Der Satz unter L9 und L13 bei Miteigentum (`MITEIGENTUM_ZAEHLT_FEST`). */
		miteigentumSatz?: string;
	} = $props();

	const fest = (kennung: string): boolean =>
		miteigentum && (LESARTEN_FEST_IM_MITEIGENTUM as readonly string[]).includes(kennung);
	// Was Votum rechnet, nicht was gespeichert ist (`holeLesartenIn`).
	const gerechnet = $derived(miteigentum ? lesartenImMiteigentum(wahl) : wahl);
</script>

<form method="POST" action="?/lesarten" class="felder" use:enhance={absenden()}>
	{#each lesarten as lesart (lesart.kennung)}
		{@const zuletzt = geaendert[lesart.kennung]}
		<fieldset class="breit">
			<legend>{lesart.frage}</legend>
			{#if fest(lesart.kennung)}
				<!--
					Bei Miteigentum nur die feste Wahl und der Satz dazu (Laienprüfung
					N6, zweiter Schnitt, L-3): Wirkung, Vorgabe und Geltung sprechen vom
					Stockwerkeigentum und nennen etwa Art. 647d mit den Anwesenden.
				-->
				<p>
					<strong>{lesart.wahlen.find((w) => w.wert === gerechnet[lesart.kennung])?.bezeichnung ?? gerechnet[lesart.kennung]}</strong>
				</p>
				<p class="hilfe"><strong>{miteigentumSatz}</strong></p>
			{:else}
				<div class="wahlen">
					{#each lesart.wahlen as w (w.wert)}
						<label class="wahl">
							<input
								type="radio"
								name={lesart.kennung}
								value={w.wert}
								disabled={!darfUmstellen}
								{...angekreuzt(wahl[lesart.kennung] === w.wert)}
							/>
							<span>
								<strong>{w.bezeichnung}{w.wert === lesart.vorgabe ? ' (Vorgabe)' : ''}</strong>
								{#if w.wirkung}
									<span class="hilfe">{w.wirkung}</span>
								{/if}
								<!-- Unter der Wahl, die `folgeUnter` nennt; sonst unter jeder ausser der
								     Vorgabe (L13: Die milde Wahl ist die Vorgabe, Block C). -->
								{#if lesart.folgeMilderWahl && (lesart.folgeUnter ? w.wert === lesart.folgeUnter : w.wert !== lesart.vorgabe)}
									<span class="hilfe folge">{lesart.folgeMilderWahl}</span>
								{/if}
								<span class="hilfe">{w.fundstelle}</span>
							</span>
						</label>
					{/each}
				</div>
				<p class="hilfe">Warum die Vorgabe: {lesart.warumVorgabe}</p>
				{#if lesart.geltung}
					<p class="hilfe geltung">{lesart.geltung}</p>
				{/if}
			{/if}
			<p class="hilfe">
				{#if zuletzt}
					Zuletzt geändert von {zuletzt.durch}{zuletzt.rolle ? ` (${rolleInWorten(zuletzt.rolle)})` : ''}
					am {zeitpunktLang(zuletzt.am)}.
				{:else}
					Vorgabe, nie geändert.
				{/if}
			</p>
		</fieldset>
	{/each}
	{#if darfUmstellen}
		<button type="submit">Lesarten speichern</button>
	{/if}
</form>

<style>
	/* Die Geltung von L13 ist eine Liste mit Zeilenumbrüchen (Endfassung Block C). */
	.geltung {
		white-space: pre-line;
	}

	/*
	 * Die Folge der milden Wahl steht als eigener Absatz unter der Wirkung
	 * (E1, L11). Ein `<p>` ginge nicht: Die Hilfesätze stehen in einem
	 * `<span>` neben dem Knopf.
	 */
	.folge {
		display: block;
	}
</style>
