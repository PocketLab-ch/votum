# 0107: Reguläre Ausdrücke brauchen Zeit im Verhältnis zur Länge

- **Status:** gilt
- **Datum:** 2026-12-31
- **Rolle:** Technischer Entscheid

## Was gilt

In `src/` prüft ESLint jeden regulären Ausdruck mit zwei Regeln aus `eslint-plugin-regexp`: `no-super-linear-backtracking`
und `no-super-linear-move`. Eine Ausnahme nennt am Ort, warum der Text dort kurz ist.

Statt `/[.\s]+$/` gibt es `ohneSchluss` (`textgrenzen.ts`), statt `/\[[^\]]*\]/g` `klammerstuecke` (`klammern.ts`).

## Gemessen

An vier Probeausdrücken, deren Dauer mit dem Quadrat der Länge wächst, schlugen die Regeln jedes Mal an. Zwei Stellen
sind ausgenommen: eigene Hilfetexte und eine Zahl.

## Alternativen

- **Einzeln suchen:** Ein solcher Ausdruck sieht harmlos aus und fällt beim Lesen nicht auf.
- **Alle Regeln des Zusatzes:** Die meisten betreffen den Stil.
- **Nur Längengrenzen am Eingang:** Sie gelten zusätzlich, stehen aber nicht an jedem Weg, auf dem ein Text hereinkommt.

## Folgen

Eine Entwicklungsabhängigkeit mehr; im ausgelieferten Abbild ist sie nicht enthalten.
