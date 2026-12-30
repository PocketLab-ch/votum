/**
 * Die Matcher der Pfadteile, wie SvelteKit 3 sie erwartet: gesammelt über
 * `defineParams` statt je Datei ein `match()`. Ein Matcher gibt den Wert
 * zurück, wenn er passt, sonst `undefined`; dann antwortet SvelteKit mit 404,
 * bevor die Route betreten wird.
 *
 * Die Prüfung selbst und ihre Begründung bleiben in `kennung.ts`. Dass jeder
 * in `src/routes` verwendete Matcher hier steht, prüft
 * `tests/waechter/pfadteile.test.ts`; sonst fiele es erst beim Bau auf
 * (`param_matcher_missing`), und den fährt der Prüflauf nicht.
 */
import { defineParams } from '@sveltejs/kit/params';
import { match as istKennung } from './kennung.ts';

export const params = defineParams({
	// Klein, wie die Datenbank sie führt: Der Verlauf vergleicht Kennungen als Text.
	kennung: (wert: string) => (istKennung(wert) ? wert.toLowerCase() : undefined)
});
