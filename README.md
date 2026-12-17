# @optiond/ds

Système de design **Option/D** (« Éditorial — bis 2027 ») : tokens CSS `--od-*` (light & dark), preset Tailwind v4, profils d'impression (`paper` A4 / `deck` 16:9), polices Geist hors-ligne et manifestes IA.

## Invariants de marque

- Wordmark : `Option/D` (`/D` toujours en `#FF006E`, Geist Sans 700)
- Accent unique : `#FF006E` (WCAG AA : `#D60057` sur `#FFFFFF`, `#FF1A7C` sur `#0A0A0A`)
- Canvas : `#FFFFFF` (clair) / `#0A0A0A` (sombre)
- Signature : `— DAVID · DIGITAL —`

## Exports (`dist/`)

```css
@import "@optiond/ds/tokens.css";
@import "@optiond/ds/tailwind.css";
@import "@optiond/ds/print.css";
@import "@optiond/ds/fonts.css";
```

Manifestes IA : `@optiond/ds/ai-manifest.json`, `@optiond/ds/llms.txt`, `@optiond/ds/BRAND-AGENT.md`.

## Build

```bash
npm run build
```

Vérifie les contrastes WCAG AA (>= 4.5:1), les budgets de taille des manifestes IA et génère `dist/`.

## CLI isolé (`tools/ds-cli`)

Outil autonome hors dépendances web :

```bash
cd tools/ds-cli && npm install
npx od-ds lint <fichier>
npx od-ds pdf <in.html> --out <out.pdf> [--profile paper|deck]
npx od-ds bundle <in.html> --out <standalone.html>
```
