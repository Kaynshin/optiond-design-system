import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  FFMPEG_PRESETS,
  LOGOS,
  PRINT_TEMPLATES,
  SOCIAL_MEDIA,
  countLines,
  escapeHtml,
  formatBytes,
  resolveColorValue,
} from './catalog.mjs';

const h = React.createElement;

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
    items.push(renderToStaticMarkup(h(ds.Badge, { variant: 'accent', size: 'sm' }, label)));
  }
  return items.join('');
}

export function renderTokenSwatches(ds, manifest, contrastByToken) {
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

export function renderTokenTableRows(ds, manifest, contrastByToken) {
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

export function renderContrastMatrix(ds, contrastEntries) {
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

export function renderComponentShowcase(ds) {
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
          h(
            ds.Card,
            { as: 'article', variant: 'solid', padding: 'md' },
            h('strong', null, 'Card solid'),
            h('p', { className: 'site-media-card-desc' }, 'Surface pleine #D60057 avec texte #FFFFFF conforme WCAG AA.'),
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
              toggleLabel: 'Thème sombre',
              lightLabel: 'Light',
              darkLabel: 'Dark',
            }),
          ),
          h(
            'p',
            { className: 'site-media-card-desc' },
            'Synchronise data-theme, .dark et localStorage (optiond-theme).',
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

export function renderPrintTemplates(ds) {
  return PRINT_TEMPLATES.map((tpl) => {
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
  }).join('');
}

export function renderLogos(adaptiveSvgMarkup) {
  return LOGOS.map((logo) => {
    const themeAttr = logo.stageTheme ? ` data-theme="${logo.stageTheme}"` : '';
    const preview = logo.inlineAdaptive
      ? adaptiveSvgMarkup.trim()
      : `<img src="${escapeHtml(logo.href)}" alt="${escapeHtml(logo.label)}" loading="lazy">`;
    return `
      <article class="site-logo-card">
        <div class="site-logo-stage"${themeAttr}>
          ${preview}
        </div>
        <div class="site-logo-meta">
          <span>${escapeHtml(logo.label)}</span>
          <a href="${escapeHtml(logo.href)}">SVG</a>
        </div>
      </article>
    `;
  }).join('');
}

export function renderSocialMedia(ds) {
  return SOCIAL_MEDIA.map((item) => {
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
  }).join('');
}

export function renderFfmpegPresets(ds) {
  return FFMPEG_PRESETS.map((preset) => {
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
  }).join('');
}

export function renderAiCards(ds, { aiManifestRaw, llmsTxt, brandAgentMd }) {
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

  return aiFiles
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
}
