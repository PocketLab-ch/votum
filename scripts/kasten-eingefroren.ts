/**
 * Prüfsummen der Kästen «Reglement» je Fassung (Schritt 8, Kriterium 2): je Fassung SHA-256 über alle Knoten mit
 * `ergebniskarte` allein und ohne hinterlegte Regel (`karteMitReglement` mit `null`), dazu der Kasten im Miteigentum.
 * Die Probe `tests/domain/kasten-eingefroren.test.ts` rechnet dasselbe und vergleicht mit
 * `tests/domain/kasten-eingefroren.fixture.json`. Neu festhalten nur für eine neue Fassung, nie für eine bestehende:
 *
 *   docker run --rm -v "$PWD:/app" -w /app node:24-alpine ./node_modules/.bin/vite-node scripts/kasten-eingefroren.ts
 */
import { alleFassungen } from '#lib/rules/index.js';
import { kastenpruefsummen } from '../tests/domain/kasten-eingefroren.rechnen';

console.log(JSON.stringify(kastenpruefsummen(alleFassungen()), null, '\t'));
