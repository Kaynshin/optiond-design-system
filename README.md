# @optiond/ds

Système de design **Option/D** (« Éditorial — bis 2027 ») : tokens CSS `--od-*` (clair & sombre), preset Tailwind v4, 10 composants React invariants + `components.css`, vitrine statique `site/`, assets/gabarits `brand/`, profils d'impression (`paper` A4 / `deck` 16:9), polices Geist hors-ligne et manifestes IA.

## Invariants de marque

- Wordmark : `Option/D` (`/D` toujours en `#FF006E`, Geist Sans 700, tracking `-0.04em`)
- Accent unique : `#FF006E` (WCAG AA : `#D60057` sur `#FFFFFF`, `#FF1A7C` sur `#0A0A0A`)
- Canvas : `#FFFFFF` (clair) / `#0A0A0A` (sombre), rayon `0px`, zéro ombre/dégradé/bichromie
- Typographie : `Geist Sans` (400/500/600/700) et `Geist Mono` (400/500)
- Signature : `— DAVID · DIGITAL —`

## Exports (`dist/`)

### CSS

```css
@import "@optiond/ds/tokens.css";
@import "@optiond/ds/tailwind.css";
@import "@optiond/ds/components.css";
@import "@optiond/ds/print.css";
@import "@optiond/ds/fonts.css";
```

- `tokens.css` ne contient aucun `@font-face` (les apps Next.js chargent Geist via `next/font` ; `fonts.css` est réservé aux exports PDF/HTML hors-ligne).
- `components.css` est encapsulé dans `@layer components { ... }` pour rester surchargeable par Tailwind v4.

### Composants React (`@optiond/ds/react`)

Compatible React `^18.2.0 || ^19.0.0`, build ESM avec modules préservés et types `.d.ts` (directive `'use client'` uniquement sur `ThemeToggle`).

```tsx
import {
  Wordmark,
  Signature,
  Button,
  Input,
  Card,
  Badge,
  SectionHeader,
  ThemeToggle,
  Callout,
  Container,
} from '@optiond/ds/react';
```

`Button` supporte `asChild` pour envelopper directement un `<Link>` Next.js sans nœud DOM supplémentaire.

### Manifestes IA

- `@optiond/ds/ai-manifest.json`
- `@optiond/ds/llms.txt`
- `@optiond/ds/BRAND-AGENT.md`

## Vitrine statique (`site/`)

Remplace Storybook par une vitrine statique légère prête à être servie sur `https://ds.lab.optiond.fr` (tokens clair/sombre, typographie Geist, aperçu des 10 composants React, gabarits print/médias et accès direct à `/ai-manifest.json`, `/llms.txt`, `/BRAND-AGENT.md`).

```bash
npm run build
npm run build:site
```

Déploiement statique Coolify : build `npm ci && npm run build && npm run build:site`, répertoire publié `site`.

## Assets, gabarits & presets médias (`brand/`, < 500 Ko)

- `brand/logos/` : `optiond-logo-light.svg`, `optiond-logo-dark.svg`, `optiond-icon.svg`, `optiond-logo-adaptive.svg`
- `brand/templates/` : `paper-devis-opco.html` (A4 devis/OPCO) et `deck-presentation.html` (16:9 sombre), validés `od-ds lint`, `od-ds bundle` et `od-ds pdf`
- `brand/media/` :
  - Scripts exécutables (`--dry-run` supporté) : `ffmpeg-video-16x9.sh`, `ffmpeg-video-9x16.sh`, `ffmpeg-audio-loudness.sh` (`social` `-14 LUFS`, `youtube` `-16 LUFS`, `podcast` `-19 LUFS`, `-1 dBTP`)
  - Sous-titres : `subtitles-optiond.ass` (16:9) et `subtitles-optiond-9x16.ass` (9:16), Geist + `#FF006E`
  - Gabarits sociaux HTML/CSS : `social-og-1200x630.html`, `social-linkedin-carousel-1080x1350.html`, `social-youtube-thumb-1280x720.html`

## Commandes & Vérification

```bash
npm ci
npm run build
npm run build:site
npm run typecheck
npm test
```

## CLI isolé (`tools/ds-cli`)

Outil autonome hors dépendances web :

```bash
cd tools/ds-cli && npm ci
npx od-ds lint <fichier>
npx od-ds pdf <in.html> --out <out.pdf> [--profile paper|deck]
npx od-ds bundle <in.html> --out <standalone.html>
```
