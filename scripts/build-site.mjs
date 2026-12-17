import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = resolve(ROOT, 'dist');
const BRAND_DIR = resolve(ROOT, 'brand');
const SITE_SRC_DIR = resolve(ROOT, 'src', 'site');
const SITE_DIR = resolve(ROOT, 'site');

const h = React.createElement;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function assertExists(targetPath, hint) {
  if (!existsSync(targetPath)) {
    throw new Error(`Missing required input: ${targetPath}${hint ? ` (${hint})` : ''}`);
  }
}

function resolveColorValue(tokenName, tokens, depth = 0) {
  if (depth > 6) {
    return null;
  }
  const raw = tokens[tokenName];
  if (!raw) {
    return null;
  }
  const refMatch = raw.match(/^var\(\s*(--od-[a-z0-9-]+)\s*\)$/i);
  if (refMatch) {
    return resolveColorValue(refMatch[1], tokens, depth + 1);
  }
  return /^(?:#[0-9a-f]{3,8}|rgba?\()/i.test(raw) ? raw : null;
}

function parseContrastEntries(ratios) {
  const entries = [];
  for (const [key, ratio] of Object.entries(ratios)) {
    const match = key.match(/^(light|dark):(--od-[a-z0-9-]+)\/(--od-[a-z0-9-]+)$/i);
    if (!match) {
      continue;
    }
    entries.push({
      theme: match[1],
      fg: match[2],
      bg: match[3],
      ratio: Number(ratio),
    });
  }
  return entries;
}

function indexContrastsByToken(entries) {
  const byToken = new Map();
  for (const entry of entries) {
    const existing = byToken.get(entry.fg) ?? [];
    existing.push(entry);
    byToken.set(entry.fg, existing);
  }
  return byToken;
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} o`;
  }
  return `${(bytes / 1024).toFixed(2)} Ko`;
}

function countLines(text) {
  const trimmed = text.trimEnd();
  return trimmed.length === 0 ? 0 : trimmed.split('\n').length;
}

function copyDirectoryWithRewrite(srcDir, destDir) {
  mkdirSync(destDir, { recursive: true });
  const copied = [];
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    if (entry.isDirectory()) {
      copied.push(...copyDirectoryWithRewrite(srcPath, destPath));
      continue;
    }
    if (entry.name.endsWith('.html')) {
      const content = readFileSync(srcPath, 'utf8').replaceAll('../../dist/', '../assets/');
      writeFileSync(destPath, content, 'utf8');
    } else {
      cpSync(srcPath, destPath);
    }
    copied.push(destPath);
  }
  return copied;
}

function renderContrastBadges(ds, tokenName, contrastByToken) {
  const matches = contrastByToken.get(tokenName) ?? [];
  if (matches.length === 0) {
    return '';
  }
  const bestByTheme = new Map();
  for (const item of matches) {
    const current = bestByTheme.get(item.theme);
    if (!current || item.bg === '--od-canvas') {
      bestByTheme.set(item.theme, item);
    }
  }
  const items = [];
  for (const theme of ['light', 'dark']) {
    const match = bestByTheme.get(theme);
    if (!match) {
      continue;
    }
    const label = `${theme === 'light' ? 'L' : 'D'} AA ${match.ratio.toFixed(2)}:1`;
    items.push(
      renderToStaticMarkup(
        h(ds.Badge, { variant: 'accent', size: 'sm' }, label),
      ),
    );
  }
  return items.join('');
}

function renderTokenSwatches(ds, manifest, contrastByToken) {
  const lightTokens = manifest.tokens.light;
  const darkTokens = manifest.tokens.dark;
  const cards = [];

  for (const [tokenName, lightValue] of Object.entries(lightTokens)) {
    if (!resolveColorValue(tokenName, lightTokens)) {
      continue;
    }
    const darkValue = darkTokens[tokenName] ?? 'hérité';
    const badges = renderContrastBadges(ds, tokenName, contrastByToken);
    cards.push(`
      <article class="site-swatch-card">
        <div class="site-swatch-bar" style="background: var(${escapeHtml(tokenName)})"></div>
        <div class="site-swatch-meta">
          <div class="site-swatch-head">
            <code class="site-token-name">${escapeHtml(tokenName)}</code>
            <button type="button" class="site-copy-btn" data-copy="var(${escapeHtml(tokenName)})" data-copy-feedback="Copié">Copier</button>
          </div>
          <div class="site-swatch-values">
            <span>Light : ${escapeHtml(lightValue)}</span>
            <span>Dark : ${escapeHtml(darkValue)}</span>
          </div>
          ${badges ? `<div class="site-swatch-badges">${badges}</div>` : ''}
        </div>
      </article>
    `);
  }

  return cards.join('');
}

function renderTokenTableRows(ds, manifest, contrastByToken) {
  const lightTokens = manifest.tokens.light;
  const darkTokens = manifest.tokens.dark;
  const rows = [];

  for (const [tokenName, lightValue] of Object.entries(lightTokens)) {
    const darkValue = darkTokens[tokenName] ?? 'hérité';
    const isColor = Boolean(resolveColorValue(tokenName, lightTokens));
    const chip = isColor
      ? `<span class="site-chip" style="background: var(${escapeHtml(tokenName)})" aria-hidden="true"></span>`
      : '';
    const badges = renderContrastBadges(ds, tokenName, contrastByToken);
    rows.push(`
      <tr>
        <td>
          <span class="site-chip-cell">
            ${chip}
            <code class="site-token-name">${escapeHtml(tokenName)}</code>
          </span>
        </td>
        <td><code class="site-token-code">${escapeHtml(lightValue)}</code></td>
        <td><code class="site-token-code">${escapeHtml(darkValue)}</code></td>
        <td>${badges || '<span class="site-token-code">—</span>'}</td>
        <td>
          <button type="button" class="site-copy-btn" data-copy="${escapeHtml(tokenName)}" data-copy-feedback="Copié">Copier</button>
        </td>
      </tr>
    `);
  }

  return rows.join('');
}

function renderContrastMatrix(ds, contrastEntries) {
  return contrastEntries
    .map((entry) => {
      const badge = renderToStaticMarkup(
        h(ds.Badge, { variant: 'accent', size: 'sm' }, `AA ${entry.ratio.toFixed(2)}:1`),
      );
      return `
        <div class="site-contrast-item">
          <div class="site-contrast-pair">
            <span class="site-contrast-theme">${escapeHtml(entry.theme)}</span>
            <span class="site-contrast-tokens">${escapeHtml(entry.fg)} / ${escapeHtml(entry.bg)}</span>
          </div>
          ${badge}
        </div>
      `;
    })
    .join('');
}

function renderComponentShowcase(ds) {
  const showcaseItems = [
    {
      name: 'Wordmark',
      importSnippet: "import { Wordmark } from '@optiond/ds/react';",
      tag: 'Identité',
      wide: false,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Wordmark, { size: 'sm' }),
            h(ds.Wordmark, { size: 'md' }),
            h(ds.Wordmark, { size: 'lg' }),
          ),
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Wordmark, { as: 'a', href: '#top', size: 'md', 'aria-label': 'Option/D retour en haut' }),
          ),
        ),
      ),
    },
    {
      name: 'Signature',
      importSnippet: "import { Signature } from '@optiond/ds/react';",
      tag: 'Identité',
      wide: false,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(ds.Signature, { as: 'span' }),
          h(ds.Signature, { as: 'p' }),
        ),
      ),
    },
    {
      name: 'Button',
      importSnippet: "import { Button } from '@optiond/ds/react';",
      tag: 'Actions',
      wide: true,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Button, { variant: 'primary', size: 'md' }, 'Primaire'),
            h(ds.Button, { variant: 'accent', size: 'md' }, 'Accent AA'),
            h(ds.Button, { variant: 'secondary', size: 'md' }, 'Secondaire'),
            h(ds.Button, { variant: 'ghost', size: 'md' }, 'Fantôme'),
            h(ds.Button, { variant: 'primary', size: 'md', disabled: true }, 'Désactivé'),
          ),
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Button, { variant: 'secondary', size: 'sm' }, 'Petit'),
            h(ds.Button, { variant: 'secondary', size: 'md' }, 'Moyen'),
            h(ds.Button, { variant: 'secondary', size: 'lg' }, 'Grand'),
            h(
              ds.Button,
              { variant: 'accent', size: 'md', asChild: true },
              h('a', { href: '#ia' }, 'Lien asChild vers IA'),
            ),
          ),
        ),
      ),
    },
    {
      name: 'Input',
      importSnippet: "import { Input } from '@optiond/ds/react';",
      tag: 'Formulaire',
      wide: true,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-grid' },
          h(ds.Input, {
            id: 'demo-input-default',
            label: 'Entreprise',
            placeholder: 'Option/D SAS',
          }),
          h(ds.Input, {
            id: 'demo-input-hint',
            type: 'email',
            label: 'Email professionnel',
            placeholder: 'contact@optiond.fr',
            hint: 'Utilisé pour le dossier OPCO.',
          }),
          h(ds.Input, {
            id: 'demo-input-error',
            label: 'Numéro SIRET',
            defaultValue: '1234',
            error: 'Le numéro SIRET requiert 14 chiffres.',
          }),
        ),
      ),
    },
    {
      name: 'Card',
      importSnippet: "import { Card } from '@optiond/ds/react';",
      tag: 'Surfaces',
      wide: true,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-grid' },
          h(
            ds.Card,
            { as: 'article', variant: 'default', padding: 'md' },
            h('strong', null, 'Card default'),
            h('p', { className: 'site-media-card-desc' }, 'Surface principale bordée 1px sans rayon.'),
          ),
          h(
            ds.Card,
            { as: 'article', variant: 'soft', padding: 'md' },
            h('strong', null, 'Card soft'),
            h('p', { className: 'site-media-card-desc' }, 'Fond éditorial atténué pour blocs secondaires.'),
          ),
          h(
            ds.Card,
            { as: 'article', variant: 'interactive', padding: 'md', tabIndex: 0 },
            h('strong', null, 'Card interactive'),
            h('p', { className: 'site-media-card-desc' }, 'Contraste de bordure renforcé au survol et focus.'),
          ),
        ),
      ),
    },
    {
      name: 'Badge',
      importSnippet: "import { Badge } from '@optiond/ds/react';",
      tag: 'Métadonnées',
      wide: false,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Badge, { variant: 'default' }, 'Default'),
            h(ds.Badge, { variant: 'accent' }, 'Accent AA'),
            h(ds.Badge, { variant: 'solid' }, 'Solid'),
            h(ds.Badge, { variant: 'outline' }, 'Outline'),
          ),
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.Badge, { variant: 'accent', size: 'sm' }, 'WCAG 2.1 AA'),
            h(ds.Badge, { variant: 'outline', size: 'md' }, '0PX RADIUS'),
          ),
        ),
      ),
    },
    {
      name: 'ThemeToggle',
      importSnippet: "import { ThemeToggle } from '@optiond/ds/react';",
      tag: 'Client',
      wide: false,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(
            'div',
            { className: 'site-preview-row' },
            h(ds.ThemeToggle, {
              'data-site-theme-toggle': 'true',
              'data-light-label': 'Passer en thème clair',
              'data-dark-label': 'Passer en thème sombre',
              lightLabel: 'Passer en thème clair',
              darkLabel: 'Passer en thème sombre',
            }),
          ),
          h(
            'p',
            { className: 'site-media-card-desc' },
            'Synchronise data-theme, .dark et localStorage (od-theme).',
          ),
        ),
      ),
    },
    {
      name: 'SectionHeader',
      importSnippet: "import { SectionHeader } from '@optiond/ds/react';",
      tag: 'Structure',
      wide: true,
      markup: renderToStaticMarkup(
        h(ds.SectionHeader, {
          as: 'h3',
          index: '01',
          eyebrow: 'Catalogue éditorial',
          title: 'En-tête de section numéroté',
          description: 'Hiérarchie typographique stricte avec filet inférieur et slot d’actions aligné.',
          align: 'between',
          actions: h(ds.Button, { variant: 'secondary', size: 'sm' }, 'Action'),
        }),
      ),
    },
    {
      name: 'Callout',
      importSnippet: "import { Callout } from '@optiond/ds/react';",
      tag: 'Alertes',
      wide: true,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-grid' },
          h(
            ds.Callout,
            { variant: 'neutral', eyebrow: 'Note', title: 'Règle neutre' },
            'Filet gauche 3px, zéro ombre, contraste natif.',
          ),
          h(
            ds.Callout,
            { variant: 'accent', eyebrow: 'Accessibilité', title: 'Accent WCAG AA' },
            'Texte et filet calibrés à ≥ 4.5:1 en clair et sombre.',
          ),
          h(
            ds.Callout,
            { variant: 'contrast', eyebrow: 'Invariant', title: 'Contraste inversé' },
            'Surface inversée pour les messages structurants.',
          ),
        ),
      ),
    },
    {
      name: 'Container',
      importSnippet: "import { Container } from '@optiond/ds/react';",
      tag: 'Mise en page',
      wide: true,
      markup: renderToStaticMarkup(
        h(
          'div',
          { className: 'site-preview-stack' },
          h(
            ds.Container,
            { size: 'sm', className: 'site-container-demo' },
            h('span', { className: 'site-container-demo-label' }, 'Container size="sm" — max-width 42rem'),
          ),
          h(
            ds.Container,
            { size: 'md', className: 'site-container-demo' },
            h('span', { className: 'site-container-demo-label' }, 'Container size="md" — max-width 56rem'),
          ),
          h(
            ds.Container,
            { size: 'lg', className: 'site-container-demo' },
            h('span', { className: 'site-container-demo-label' }, 'Container size="lg" — max-width 72rem'),
          ),
        ),
      ),
    },
  ];

  return showcaseItems
    .map((item) => {
      const tagBadge = renderToStaticMarkup(h(ds.Badge, { variant: 'outline', size: 'sm' }, item.tag));
      return `
        <article class="site-comp-card${item.wide ? ' site-comp-card-wide' : ''}">
          <header class="site-comp-head">
            <div class="site-comp-title-group">
              <h3 class="site-comp-name">${escapeHtml(item.name)}</h3>
              ${tagBadge}
            </div>
            <button type="button" class="site-copy-btn" data-copy="${escapeHtml(item.importSnippet)}" data-copy-feedback="Copié">Import</button>
          </header>
          <div class="site-comp-stage">
            ${item.markup}
          </div>
        </article>
      `;
    })
    .join('');
}

function renderHtmlDocument({ ds, manifest, llmsTxt, aiManifestRaw, brandAgentMd }) {
  const contrastEntries = parseContrastEntries(manifest.contrast.ratios);
  const contrastByToken = indexContrastsByToken(contrastEntries);
  const minContrast = Math.min(...contrastEntries.map((item) => item.ratio)).toFixed(2);
  const totalTokens = Object.keys(manifest.tokens.light).length;

  const headerWordmark = renderToStaticMarkup(
    h(ds.Wordmark, { as: 'a', href: '#top', size: 'md' }),
  );
  const headerVersionBadge = renderToStaticMarkup(
    h(ds.Badge, { variant: 'outline', size: 'sm' }, `v${manifest.version}`),
  );
  const headerThemeToggle = renderToStaticMarkup(
    h(ds.ThemeToggle, {
      'data-site-theme-toggle': 'true',
      'data-light-label': 'Passer en thème clair',
      'data-dark-label': 'Passer en thème sombre',
      lightLabel: 'Passer en thème clair',
      darkLabel: 'Passer en thème sombre',
    }),
  );

  const heroBadges = [
    renderToStaticMarkup(h(ds.Badge, { variant: 'solid', size: 'sm' }, manifest.system)),
    renderToStaticMarkup(h(ds.Badge, { variant: 'accent', size: 'sm' }, `WCAG 2.1 AA · min ${minContrast}:1`)),
    renderToStaticMarkup(h(ds.Badge, { variant: 'outline', size: 'sm' }, '0px · zéro ombre · hors-ligne')),
  ].join('');

  const heroActions = [
    renderToStaticMarkup(
      h(
        ds.Button,
        { variant: 'primary', size: 'md', asChild: true },
        h('a', { href: './ai-manifest.json' }, 'ai-manifest.json'),
      ),
    ),
    renderToStaticMarkup(
      h(
        ds.Button,
        { variant: 'accent', size: 'md', asChild: true },
        h('a', { href: './llms.txt' }, 'llms.txt'),
      ),
    ),
    renderToStaticMarkup(
      h(
        ds.Button,
        { variant: 'secondary', size: 'md', asChild: true },
        h('a', { href: './BRAND-AGENT.md' }, 'BRAND-AGENT.md'),
      ),
    ),
  ].join('');

  const tokensHeader = renderToStaticMarkup(
    h(ds.SectionHeader, {
      index: '01',
      eyebrow: 'Tokens CSS (--od-*)',
      title: 'Palette Light & Dark',
      description: `${totalTokens} variables CSS vérifiées à la compilation. ${contrastEntries.length} paires de contraste WCAG 2.1 AA mesurées (minimum ${minContrast}:1).`,
      align: 'between',
      actions: h(ds.Badge, { variant: 'accent', size: 'md' }, `${contrastEntries.length}/${contrastEntries.length} AA PASS`),
    }),
  );

  const typoHeader = renderToStaticMarkup(
    h(ds.SectionHeader, {
      index: '02',
      eyebrow: 'Polices embarquées hors-ligne',
      title: 'Typographie Geist & Geist Mono',
      description: 'Polices woff2 servies localement via @optiond/ds/fonts.css sans requête réseau externe.',
    }),
  );

  const componentsHeader = renderToStaticMarkup(
    h(ds.SectionHeader, {
      index: '03',
      eyebrow: '@optiond/ds/react',
      title: '10 composants invariants',
      description: 'Aperçus HTML générés directement depuis dist/react/index.js via renderToStaticMarkup.',
      align: 'between',
      actions: h(ds.Badge, { variant: 'outline', size: 'md' }, 'React 18 / 19 · ESM'),
    }),
  );

  const printMediaHeader = renderToStaticMarkup(
    h(ds.SectionHeader, {
      index: '04',
      eyebrow: 'Impression, Logos & Médias',
      title: 'Print & Médias',
      description: 'Gabarits A4 OPCO, présentation 16:9, logos vectoriels, formats sociaux, sous-titres ASS et presets FFmpeg.',
    }),
  );

  const aiHeader = renderToStaticMarkup(
    h(ds.SectionHeader, {
      index: '05',
      eyebrow: 'Contrats lisibles par agents',
      title: 'Manifestes IA',
      description: 'Fichiers compacts distribués dans le package et servis à la racine de la vitrine statique.',
    }),
  );

  const wordmarkSpecimen = renderToStaticMarkup(h(ds.Wordmark, { size: 'lg' }));
  const signatureSpecimen = renderToStaticMarkup(h(ds.Signature, { as: 'p' }));
  const footerWordmark = renderToStaticMarkup(h(ds.Wordmark, { as: 'a', href: '#top', size: 'sm' }));
  const footerSignature = renderToStaticMarkup(h(ds.Signature, { as: 'p' }));

  const tokenSwatchesHtml = renderTokenSwatches(ds, manifest, contrastByToken);
  const tokenTableRowsHtml = renderTokenTableRows(ds, manifest, contrastByToken);
  const contrastMatrixHtml = renderContrastMatrix(ds, contrastEntries);
  const componentsHtml = renderComponentShowcase(ds);

  const printTemplates = [
    {
      title: 'Devis formation OPCO',
      badge: 'Profil paper · A4',
      description: 'Format A4, marges 16mm 14mm, fond blanc, encre noire et accent AA #D60057.',
      href: './templates/paper-devis-opco.html',
      file: 'paper-devis-opco.html',
    },
    {
      title: 'Présentation 16:9',
      badge: 'Profil deck · 16in × 9in',
      description: 'Diapositives plein cadre .od-slide sur fond sombre #0A0A0A et accent AA #FF1A7C.',
      href: './templates/deck-presentation.html',
      file: 'deck-presentation.html',
    },
  ];

  const logos = [
    {
      label: 'Logo clair',
      file: 'optiond-logo-light.svg',
      href: './logos/optiond-logo-light.svg',
      stageTheme: 'light',
    },
    {
      label: 'Logo sombre',
      file: 'optiond-logo-dark.svg',
      href: './logos/optiond-logo-dark.svg',
      stageTheme: 'dark',
    },
    {
      label: 'Icône carrée /D',
      file: 'optiond-icon.svg',
      href: './logos/optiond-icon.svg',
      stageTheme: 'light',
    },
    {
      label: 'Logo adaptatif (tokens)',
      file: 'optiond-logo-adaptive.svg',
      href: './logos/optiond-logo-adaptive.svg',
      stageTheme: '',
    },
  ];

  const socialMedia = [
    {
      title: 'OpenGraph 1200×630',
      badge: 'Social · OG',
      description: 'Carte de partage éditoriale sur grille Option/D.',
      href: './media/social-og-1200x630.html',
      actionLabel: 'Ouvrir l’aperçu',
    },
    {
      title: 'Carrousel LinkedIn 1080×1350',
      badge: 'Social · 4:5',
      description: 'Format vertical portrait pour publications pédagogiques.',
      href: './media/social-linkedin-carousel-1080x1350.html',
      actionLabel: 'Ouvrir l’aperçu',
    },
    {
      title: 'Miniature YouTube 1280×720',
      badge: 'Vidéo · 16:9',
      description: 'Gabarit sombre à fort contraste typographique.',
      href: './media/social-youtube-thumb-1280x720.html',
      actionLabel: 'Ouvrir l’aperçu',
    },
    {
      title: 'Sous-titres ASS Option/D',
      badge: 'Subtitles · ASS v4+',
      description: 'Styles Geist pour titres, sous-titres horizontaux et format vertical.',
      href: './media/subtitles-optiond.ass',
      actionLabel: 'Télécharger .ass',
    },
  ];

  const ffmpegPresets = [
    {
      name: 'ffmpeg-video-16x9.sh',
      spec: '1920×1080 · H.264 CRF 18 · -16 LUFS',
      href: './media/ffmpeg-video-16x9.sh',
      command: './brand/media/ffmpeg-video-16x9.sh --subtitles brand/media/subtitles-optiond.ass input.mp4 output.mp4',
    },
    {
      name: 'ffmpeg-video-9x16.sh',
      spec: '1080×1920 · H.264 CRF 18 · -14 LUFS',
      href: './media/ffmpeg-video-9x16.sh',
      command: './brand/media/ffmpeg-video-9x16.sh --subtitles brand/media/subtitles-optiond.ass input.mp4 output.mp4',
    },
    {
      name: 'ffmpeg-audio-loudness.sh',
      spec: 'AAC 192k · social (-14) / youtube (-16) / podcast (-19)',
      href: './media/ffmpeg-audio-loudness.sh',
      command: './brand/media/ffmpeg-audio-loudness.sh --profile youtube input.wav output.m4a',
    },
  ];

  const aiFiles = [
    {
      name: 'ai-manifest.json',
      href: './ai-manifest.json',
      description: 'Spécification structurée complète : invariants, tokens light/dark, ratios WCAG AA, exports et profils print.',
      bytes: Buffer.byteLength(aiManifestRaw, 'utf8'),
      lines: countLines(aiManifestRaw),
      exportPath: '@optiond/ds/ai-manifest.json',
    },
    {
      name: 'llms.txt',
      href: './llms.txt',
      description: 'Résumé ultra-compact destiné au contexte rapide des modèles de langage et assistants de code.',
      bytes: Buffer.byteLength(llmsTxt, 'utf8'),
      lines: countLines(llmsTxt),
      exportPath: '@optiond/ds/llms.txt',
    },
    {
      name: 'BRAND-AGENT.md',
      href: './BRAND-AGENT.md',
      description: 'Guide normatif Markdown pour les agents IA : invariants verrouillés, interdits et table des tokens.',
      bytes: Buffer.byteLength(brandAgentMd, 'utf8'),
      lines: countLines(brandAgentMd),
      exportPath: '@optiond/ds/BRAND-AGENT.md',
    },
  ];

  const printTemplatesHtml = printTemplates
    .map((tpl) => {
      const badge = renderToStaticMarkup(h(ds.Badge, { variant: 'accent', size: 'sm' }, tpl.badge));
      const openBtn = renderToStaticMarkup(
        h(ds.Button, { variant: 'primary', size: 'sm', asChild: true }, h('a', { href: tpl.href }, 'Ouvrir le gabarit')),
      );
      return `
        <article class="od-card od-card-default od-card-pad-md site-media-card">
          <div>
            <div class="site-media-card-head">
              <h3 class="site-media-card-title">${escapeHtml(tpl.title)}</h3>
              ${badge}
            </div>
            <p class="site-media-card-desc">${escapeHtml(tpl.description)}</p>
          </div>
          <div class="site-media-card-actions">
            ${openBtn}
            <code class="site-token-code">${escapeHtml(tpl.file)}</code>
          </div>
        </article>
      `;
    })
    .join('');

  const logosHtml = logos
    .map((logo) => {
      const themeAttr = logo.stageTheme ? ` data-theme="${logo.stageTheme}"` : '';
      return `
        <article class="site-logo-card">
          <div class="site-logo-stage"${themeAttr}>
            <img src="${escapeHtml(logo.href)}" alt="${escapeHtml(logo.label)}" loading="lazy">
          </div>
          <div class="site-logo-meta">
            <span>${escapeHtml(logo.label)}</span>
            <a href="${escapeHtml(logo.href)}">SVG</a>
          </div>
        </article>
      `;
    })
    .join('');

  const socialMediaHtml = socialMedia
    .map((item) => {
      const badge = renderToStaticMarkup(h(ds.Badge, { variant: 'outline', size: 'sm' }, item.badge));
      const linkBtn = renderToStaticMarkup(
        h(ds.Button, { variant: 'secondary', size: 'sm', asChild: true }, h('a', { href: item.href }, item.actionLabel)),
      );
      return `
        <article class="od-card od-card-default od-card-pad-md site-media-card">
          <div>
            <div class="site-media-card-head">
              <h3 class="site-media-card-title">${escapeHtml(item.title)}</h3>
              ${badge}
            </div>
            <p class="site-media-card-desc">${escapeHtml(item.description)}</p>
          </div>
          <div class="site-media-card-actions">
            ${linkBtn}
          </div>
        </article>
      `;
    })
    .join('');

  const presetsHtml = ffmpegPresets
    .map((preset) => {
      const badge = renderToStaticMarkup(h(ds.Badge, { variant: 'default', size: 'sm' }, 'FFmpeg'));
      return `
        <article class="od-card od-card-soft od-card-pad-md site-preset-card">
          <div class="site-media-card-head">
            <div>
              <h3 class="site-media-card-title">${escapeHtml(preset.name)}</h3>
              <p class="site-media-card-desc">${escapeHtml(preset.spec)}</p>
            </div>
            ${badge}
          </div>
          <pre class="site-preset-cmd"><code>${escapeHtml(preset.command)}</code></pre>
          <div class="site-media-card-actions">
            <a class="od-btn od-btn-secondary od-btn-sm" href="${escapeHtml(preset.href)}">Script .sh</a>
            <button type="button" class="site-copy-btn" data-copy="${escapeHtml(preset.command)}" data-copy-feedback="Copié">Copier</button>
          </div>
        </article>
      `;
    })
    .join('');

  const aiCardsHtml = aiFiles
    .map((file) => {
      const sizeBadge = renderToStaticMarkup(h(ds.Badge, { variant: 'outline', size: 'sm' }, formatBytes(file.bytes)));
      const linesBadge = renderToStaticMarkup(
        h(ds.Badge, { variant: 'default', size: 'sm' }, `${file.lines} ${file.lines > 1 ? 'lignes' : 'ligne'}`),
      );
      const openBtn = renderToStaticMarkup(
        h(ds.Button, { variant: 'primary', size: 'sm', asChild: true }, h('a', { href: file.href }, 'Ouvrir')),
      );
      return `
        <article class="od-card od-card-default od-card-pad-md site-media-card">
          <div>
            <div class="site-media-card-head">
              <h3 class="site-media-card-title">${escapeHtml(file.name)}</h3>
            </div>
            <p class="site-media-card-desc">${escapeHtml(file.description)}</p>
          </div>
          <div class="site-ai-metrics">
            ${sizeBadge}
            ${linesBadge}
          </div>
          <div class="site-media-card-actions">
            ${openBtn}
            <button type="button" class="site-copy-btn" data-copy="${escapeHtml(file.exportPath)}" data-copy-feedback="Copié">Copier export</button>
          </div>
        </article>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="fr" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Option/D — Design System (${escapeHtml(manifest.system)})</title>
  <meta name="description" content="Vitrine statique du design system Option/D : tokens CSS, typographie Geist hors-ligne, 10 composants React, gabarits print et manifestes IA.">
  <link rel="icon" type="image/svg+xml" href="./logos/optiond-icon.svg">
  <link rel="stylesheet" href="./assets/tokens.css">
  <link rel="stylesheet" href="./assets/fonts.css">
  <link rel="stylesheet" href="./assets/components.css">
  <link rel="stylesheet" href="./assets/site.css">
</head>
<body id="top">
  <a class="site-skip" href="#main">Aller au contenu</a>

  <header class="site-header">
    <div class="od-container od-container-xl site-header-inner">
      <div class="site-header-brand">
        ${headerWordmark}
        ${headerVersionBadge}
      </div>
      <nav class="site-nav" aria-label="Navigation principale">
        <a class="site-nav-link" href="#tokens">Tokens</a>
        <a class="site-nav-link" href="#typographie">Typographie</a>
        <a class="site-nav-link" href="#composants">Composants</a>
        <a class="site-nav-link" href="#print-media">Print &amp; Médias</a>
        <a class="site-nav-link" href="#ia">IA</a>
      </nav>
      <div class="site-header-actions">
        ${headerThemeToggle}
      </div>
    </div>
  </header>

  <main id="main">
    <section class="site-hero">
      <div class="od-container od-container-xl">
        <div class="site-hero-rule" aria-hidden="true"></div>
        <div class="site-hero-kicker">
          ${heroBadges}
        </div>
        <h1 class="site-hero-title">Option<span class="site-hero-accent">/D</span> Design System</h1>
        <p class="site-hero-lead">
          Système de design éditorial « ${escapeHtml(manifest.system)} » pour les produits web, documents OPCO, présentations 16:9 et agents IA.
          Contraste mesuré WCAG 2.1 AA, angles vifs 0px, zéro ombre, zéro dégradé et polices Geist intégralement embarquées hors-ligne.
        </p>
        <div class="site-hero-actions">
          ${heroActions}
          <button type="button" class="site-copy-btn" data-copy="import '@optiond/ds/tokens.css';" data-copy-feedback="Import copié">Copier import CSS</button>
        </div>
        <div class="site-specs">
          <div class="site-spec-item">
            <span class="site-spec-label">Wordmark</span>
            <span class="site-spec-value">${escapeHtml(manifest.brand.wordmark.text)} (${escapeHtml(manifest.brand.wordmark.accentColor)} · 700 · ${escapeHtml(manifest.brand.wordmark.letterSpacing)})</span>
          </div>
          <div class="site-spec-item">
            <span class="site-spec-label">Canvas Light / Dark</span>
            <span class="site-spec-value">${escapeHtml(manifest.brand.canvas.light)} / ${escapeHtml(manifest.brand.canvas.dark)}</span>
          </div>
          <div class="site-spec-item">
            <span class="site-spec-label">Accent AA Light / Dark</span>
            <span class="site-spec-value">${escapeHtml(manifest.brand.accent.aaLight)} / ${escapeHtml(manifest.brand.accent.aaDark)}</span>
          </div>
          <div class="site-spec-item">
            <span class="site-spec-label">Géométrie</span>
            <span class="site-spec-value">radius ${escapeHtml(manifest.brand.radius)} · 0 ombre · 0 dégradé</span>
          </div>
          <div class="site-spec-item">
            <span class="site-spec-label">Signature</span>
            <span class="site-spec-value">${escapeHtml(manifest.brand.signature)}</span>
          </div>
        </div>
      </div>
    </section>

    <section id="tokens" class="site-section">
      <div class="od-container od-container-xl">
        ${tokensHeader}
        <div class="site-section-body">
          <div>
            <h3 class="site-subsection-title">Nuancier actif (basculez le thème pour observer les valeurs résolues)</h3>
            <div class="site-swatch-grid">
              ${tokenSwatchesHtml}
            </div>
          </div>
          <div>
            <h3 class="site-subsection-title">Table complète des tokens (${totalTokens})</h3>
            <div class="site-table-wrap">
              <table class="site-table">
                <thead>
                  <tr>
                    <th scope="col">Token</th>
                    <th scope="col">Light (:root)</th>
                    <th scope="col">Dark ([data-theme="dark"], .dark)</th>
                    <th scope="col">WCAG 2.1 AA</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${tokenTableRowsHtml}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 class="site-subsection-title">Matrice de contraste WCAG 2.1 AA (${contrastEntries.length} paires vérifiées)</h3>
            <div class="site-contrast-grid">
              ${contrastMatrixHtml}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="typographie" class="site-section">
      <div class="od-container od-container-xl">
        ${typoHeader}
        <div class="site-section-body">
          <div class="site-type-grid">
            <article class="od-card od-card-default od-card-pad-md site-type-card">
              <header class="site-type-header">
                <h3 class="site-type-family">Geist Sans</h3>
                <code class="site-type-token">--od-font-sans</code>
              </header>
              <div class="site-type-specimen">
                <div class="site-type-row">
                  <span class="site-type-meta">700 · tracking -0.04em · Wordmark invariant</span>
                  <div>${wordmarkSpecimen}</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">700 · Display éditorial · -0.04em</span>
                  <div class="site-type-sans-700">Clarté éditoriale et contraste absolu.</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">600 · Sous-titre · -0.02em</span>
                  <div class="site-type-sans-600">Formation IA pragmatique en Haute-Savoie</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">500 · Emphase interface</span>
                  <div class="site-type-sans-500">Interfaces lisibles, structurées par la grille et le filet 1px.</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">400 · Corps de texte</span>
                  <div class="site-type-sans-400">Chaque composant s’appuie exclusivement sur les variables --od-* pour basculer proprement entre clair, sombre et impression.</div>
                </div>
              </div>
            </article>

            <article class="od-card od-card-default od-card-pad-md site-type-card">
              <header class="site-type-header">
                <h3 class="site-type-family">Geist Mono</h3>
                <code class="site-type-token">--od-font-mono</code>
              </header>
              <div class="site-type-specimen">
                <div class="site-type-row">
                  <span class="site-type-meta">500 · Signature verrouillée · 0.12em</span>
                  <div>${signatureSpecimen}</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">500 · Étiquettes, indices et métadonnées</span>
                  <div class="site-type-mono-500">01 · WCAG 2.1 AA · MIN ${minContrast}:1 · 0PX RADIUS</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">400 · Tokens et commandes CLI</span>
                  <div class="site-type-mono-400">od-ds lint src/site/site.css &amp;&amp; od-ds pdf devis.html --out devis.pdf --profile paper</div>
                </div>
                <div class="site-type-row">
                  <span class="site-type-meta">Chiffres &amp; ratios</span>
                  <div class="site-type-mono-400">0123456789 · #FFFFFF / #0A0A0A · #D60057 / #FF1A7C · #FF006E</div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section id="composants" class="site-section">
      <div class="od-container od-container-xl">
        ${componentsHeader}
        <div class="site-section-body">
          <div class="site-comp-grid">
            ${componentsHtml}
          </div>
        </div>
      </div>
    </section>

    <section id="print-media" class="site-section">
      <div class="od-container od-container-xl">
        ${printMediaHeader}
        <div class="site-section-body">
          <div>
            <h3 class="site-subsection-title">Gabarits Print (A4 OPCO &amp; Deck 16:9)</h3>
            <div class="site-media-grid">
              ${printTemplatesHtml}
            </div>
          </div>

          <div>
            <h3 class="site-subsection-title">Logos vectoriels SVG</h3>
            <div class="site-logo-grid">
              ${logosHtml}
            </div>
          </div>

          <div>
            <h3 class="site-subsection-title">Formats sociaux &amp; sous-titres</h3>
            <div class="site-media-grid">
              ${socialMediaHtml}
            </div>
          </div>

          <div>
            <h3 class="site-subsection-title">Presets FFmpeg (vidéo 16:9, 9:16 et loudness audio)</h3>
            <div class="site-preset-list">
              ${presetsHtml}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="ia" class="site-section">
      <div class="od-container od-container-xl">
        ${aiHeader}
        <div class="site-section-body">
          <div class="site-ai-grid">
            ${aiCardsHtml}
          </div>

          <div class="site-code-panel">
            <div class="site-code-panel-head">
              <span class="site-code-panel-title">Aperçu direct : llms.txt</span>
              <button type="button" class="site-copy-btn" data-copy="${escapeHtml(llmsTxt)}" data-copy-feedback="Copié">Copier llms.txt</button>
            </div>
            <pre class="site-code-block"><code>${escapeHtml(llmsTxt)}</code></pre>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="od-container od-container-xl site-footer-inner">
      <div class="site-footer-meta">
        ${footerWordmark}
        <span>${escapeHtml(manifest.name)} · v${escapeHtml(manifest.version)}</span>
        <span>${escapeHtml(manifest.system)}</span>
      </div>
      ${footerSignature}
    </div>
  </footer>

  <script src="./assets/site.js" defer></script>
</body>
</html>
`;
}

export async function buildSite() {
  const requiredDistFiles = [
    'ai-manifest.json',
    'llms.txt',
    'BRAND-AGENT.md',
    'tokens.css',
    'components.css',
    'print.css',
    'fonts.css',
    'fonts',
    join('react', 'index.js'),
  ];
  for (const rel of requiredDistFiles) {
    assertExists(resolve(DIST_DIR, rel), 'run npm run build first');
  }

  assertExists(resolve(SITE_SRC_DIR, 'site.css'));
  assertExists(resolve(SITE_SRC_DIR, 'site.js'));
  assertExists(resolve(BRAND_DIR, 'logos'));
  assertExists(resolve(BRAND_DIR, 'templates'));
  assertExists(resolve(BRAND_DIR, 'media'));

  const aiManifestRaw = readFileSync(resolve(DIST_DIR, 'ai-manifest.json'), 'utf8');
  const llmsTxt = readFileSync(resolve(DIST_DIR, 'llms.txt'), 'utf8');
  const brandAgentMd = readFileSync(resolve(DIST_DIR, 'BRAND-AGENT.md'), 'utf8');
  const manifest = JSON.parse(aiManifestRaw);

  const reactEntryUrl = pathToFileURL(resolve(DIST_DIR, 'react', 'index.js')).href;
  const ds = await import(reactEntryUrl);

  const html = renderHtmlDocument({
    ds,
    manifest,
    llmsTxt,
    aiManifestRaw,
    brandAgentMd,
  });

  rmSync(SITE_DIR, { recursive: true, force: true });
  mkdirSync(resolve(SITE_DIR, 'assets', 'fonts'), { recursive: true });
  mkdirSync(resolve(SITE_DIR, 'logos'), { recursive: true });
  mkdirSync(resolve(SITE_DIR, 'templates'), { recursive: true });
  mkdirSync(resolve(SITE_DIR, 'media'), { recursive: true });

  writeFileSync(resolve(SITE_DIR, 'index.html'), html, 'utf8');

  writeFileSync(resolve(SITE_DIR, 'ai-manifest.json'), aiManifestRaw, 'utf8');
  writeFileSync(resolve(SITE_DIR, 'llms.txt'), llmsTxt, 'utf8');
  writeFileSync(resolve(SITE_DIR, 'BRAND-AGENT.md'), brandAgentMd, 'utf8');

  for (const cssFile of ['tokens.css', 'components.css', 'print.css', 'fonts.css']) {
    cpSync(resolve(DIST_DIR, cssFile), resolve(SITE_DIR, 'assets', cssFile));
  }
  cpSync(resolve(DIST_DIR, 'fonts'), resolve(SITE_DIR, 'assets', 'fonts'), { recursive: true });
  cpSync(resolve(SITE_SRC_DIR, 'site.css'), resolve(SITE_DIR, 'assets', 'site.css'));
  cpSync(resolve(SITE_SRC_DIR, 'site.js'), resolve(SITE_DIR, 'assets', 'site.js'));

  cpSync(resolve(BRAND_DIR, 'logos'), resolve(SITE_DIR, 'logos'), { recursive: true });
  copyDirectoryWithRewrite(resolve(BRAND_DIR, 'templates'), resolve(SITE_DIR, 'templates'));
  copyDirectoryWithRewrite(resolve(BRAND_DIR, 'media'), resolve(SITE_DIR, 'media'));

  const htmlBytes = Buffer.byteLength(html, 'utf8');
  const tokenCount = Object.keys(manifest.tokens.light).length;
  console.log(`site/index.html: ${htmlBytes} bytes (${tokenCount} tokens, 10 React components)`);
  console.log(`site/ ready -> ${SITE_DIR}`);

  return {
    siteDir: SITE_DIR,
    htmlBytes,
    tokenCount,
    componentCount: 10,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await buildSite();
}
