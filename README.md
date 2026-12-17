# @optiond/ds

Système de design **Option/D** (« Éditorial — bis 2027 ») : tokens CSS `--od-*` (clair & sombre), statuts RGPD, garde-fous d'ergonomie cognitive (Dr House), preset Tailwind v4, 10 composants React invariants + `components.css`, vitrine statique `site/`, assets/gabarits `brand/`, profils d'impression (`paper` A4 / `deck` 16:9), polices Geist Latin-only hors-ligne et manifestes IA.

## Invariants de marque & accessibilité

- Wordmark : `Option/D` (`/D` toujours en `#FF006E`, Geist Sans 700, tracking `-0.04em`)
- Accent unique : `#FF006E` réservé aux marks, filets et bordures ; texte et liens en WCAG 2.1 AA `#D60057` sur `#FFFFFF` et `#FF1A7C` sur `#0A0A0A` ; surfaces pleines avec texte `#FFFFFF` sur `--od-primary-solid` (`#D60057`)
- Canvas : `#FFFFFF` (clair) / `#0A0A0A` (sombre), rayon `0px`, zéro ombre/dégradé/bichromie
- Statuts sémantiques RGPD : `--od-status-ok`, `--od-status-warn`, `--od-status-danger` (validés WCAG 2.1 AA en clair et sombre)
- Ergonomie cognitive (Dr House) : corps web `>= 16px` (`--od-text-body: 1rem`) et interligne `1.55` (`--od-leading-body`), impression A4 `>= 10.5pt` / `1.45` (`--od-text-print` / `--od-leading-print`), largeur de lecture `65ch` (`--od-measure`), bascule 1 colonne `< 640px`, corps anti-halation `#E4E4E7` en mode sombre
- Persistance du thème : clé `localStorage` `optiond-theme` (`data-theme` + classe `.dark`)
- Typographie hors-ligne : `Geist` et `Geist Mono` Latin-only (`geist-latin.woff2`, `geist-mono-latin.woff2`), zéro requête Google Fonts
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

- `tokens.css` ne contient aucun `@font-face` (les apps Next.js chargent Geist via `next/font` ; `fonts.css` embarque les `.woff2` Latin-only pour les exports PDF/HTML hors-ligne).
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

`Button` supporte `asChild` pour envelopper directement un `<Link>` Next.js sans nœud DOM supplémentaire. `Card` expose les variantes `default`, `soft`, `interactive` et `solid` (`#D60057` + `#FFFFFF`). `ThemeToggle` synchronise `data-theme`, `.dark` et `localStorage` (`optiond-theme`).

### Manifestes IA

- `@optiond/ds/ai-manifest.json`
- `@optiond/ds/llms.txt`
- `@optiond/ds/BRAND-AGENT.md`

## Vitrine statique (`site/`)

Remplace Storybook par une vitrine statique légère prête à être servie sur `https://ds.lab.optiond.fr` (tokens clair/sombre, typographie Geist Latin-only, aperçu des 10 composants React, gabarits print/médias et accès direct à `/ai-manifest.json`, `/llms.txt`, `/BRAND-AGENT.md`).

```bash
npm run build
npm run build:site
```

Déploiement statique Coolify : build `npm ci && npm run build && npm run build:site`, répertoire publié `site`.

## Assets, gabarits & presets médias (`brand/`, < 500 Ko)

- `brand/logos/` : `optiond-logo-light.svg`, `optiond-logo-dark.svg`, `optiond-icon.svg`, `optiond-logo-adaptive.svg`
- `brand/templates/` (tous validés `od-ds lint` et `od-ds bundle`) :
  - `devis-formation-opco.html` : devis A4 formation professionnelle / OPCO / Qualiopi (`10.5pt / 1.45`, `.od-num` tabulaire, `.od-totals` lisible N&B, mentions L.441-10 et 40 €)
  - `devis-commercial-agents.html` : devis A4 prestations agents IA & automatisation (TVA 20 %, acompte, `.od-num`, `.od-totals` N&B, mentions L.441-10 et 40 €)
  - `fiche-david.html` : gabarit Niveau 2 Dr House (`16px / 1.55 / 65ch`, BLUF en 1 phrase, max 5 puces, bloc « Quoi dire », lien unique)
  - `deck-presentation.html` : présentation 16:9 sombre (`#0A0A0A`, corps anti-halation `#E4E4E7`, repli 1 colonne `< 640px`)
- `brand/media/` :
  - Scripts exécutables (`--dry-run` supporté) : `ffmpeg-video-16x9.sh`, `ffmpeg-video-9x16.sh`, `ffmpeg-audio-loudness.sh` (`social` `-14 LUFS`, `youtube` `-16 LUFS`, `podcast` `-19 LUFS`, `-1 dBTP`)
  - Sous-titres : `subtitles-optiond.ass` (16:9) et `subtitles-optiond-9x16.ass` (9:16), Geist + `#FF006E`
  - Gabarits sociaux HTML/CSS : `social-og-1200x630.html`, `social-linkedin-carousel-1080x1350.html`, `social-youtube-thumb-1280x720.html`

## Licence & marques

- Licence SPDX : `(MIT AND OFL-1.1)` (code sous `MIT`, polices Geist sous `OFL-1.1`, voir `LICENSE`).
- Marques et éléments d'identité (`Option/D`, `— DAVID · DIGITAL —`, logos) exclus de la licence libre : voir `TRADEMARKS.md`.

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
