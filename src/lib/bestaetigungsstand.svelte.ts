/**
 * Ob die Bestätigung dieser Sitzung noch gilt (Entscheid 0103), auch wenn die Frist bei
 * geöffneter Seite abläuft. Nur für die Anzeige: Der Server prüft jede Aktion selbst.
 */
export function bestaetigungsstand(bis: () => string | null): { readonly gilt: boolean } {
	let jetzt = $state(Date.now());
	$effect(() => {
		const uhr = setInterval(() => (jetzt = Date.now()), 15_000);
		return () => clearInterval(uhr);
	});
	return {
		get gilt() {
			const ende = bis();
			return ende !== null && new Date(ende).getTime() > jetzt;
		}
	};
}
