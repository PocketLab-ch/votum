/**
 * Der Wächter über reguläre Ausdrücke schlägt an (Entscheid 0107).
 *
 * Gefahren wird die echte Einstellung aus `eslint.config.js`, nicht eine Kopie der
 * Regeln: Fiele der Zusatz dort heraus, bliebe der Prüflauf sonst grün.
 */
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
async function regeln(ausdruck: string): Promise<string[]> {
	const [e] = await eslint.lintText(`export const f = (t: string) => t.replace(${ausdruck}, '');\n`, {
		filePath: 'src/lib/domain/probe-ausdruck.ts'
	});
	return e.messages.map((m) => m.ruleId ?? '').filter((r) => r.startsWith('regexp/'));
}

describe('Reguläre Ausdrücke unter src', () => {
	it.each(['/[.\\s]+$/', '/[.;,]+$/', '/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/', '/\\s*[\\p{Cc}\\u2028]+\\s*/gu'])(
		'meldet %s',
		async (ausdruck) => expect(await regeln(ausdruck)).not.toEqual([]),
		30_000
	);
	it('lässt lineare in Ruhe', async () => {
		for (const a of ['/^-|-$/g', '/[^a-z0-9]+/g', '/%/']) expect(await regeln(a)).toEqual([]);
	}, 30_000);
});
