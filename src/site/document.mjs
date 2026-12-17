import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  escapeHtml,
  indexContrastsByToken,
  parseContrastEntries,
} from './catalog.mjs';
import {
  renderAiCards,
  renderComponentShowcase,
  renderContrastMatrix,
  renderFfmpegPresets,
  renderLogos,
  renderPrintTemplates,
  renderSocialMedia,
  renderTokenSwatches,
  renderTokenTableRows,
} from './sections.mjs';

const h = React.createElement;

export function renderHtmlDocument({
  ds,
  manifest,
  llmsTxt,
  aiManifestRaw,
  brandAgentMd,
  adaptiveSvgMarkup,
}) {
  const contrastEntries = parseContrastEntries(manifest.contrast.ratios);
  const contrastByToken = indexContrastsByToken(contrastEntries);
  const minContrast = Math.min(...contrastEntries.map((item) => item.ratio)).toFixed(2);
  const totalTokens = Object.keys(manifest.tokens.light).length;

  const headerWordmark = renderToStaticMarkup(h(ds.Wordmark, { as: 'a', href: '#top', size: 'md' }));
  const headerVersionBadge = renderToStaticMarkup(
    h(ds.Badge, { variant: 'outline', size: 'sm' }, `v${manifest.version}`),
  );
  const headerThemeToggle = renderToStaticMarkup(
    h(ds.ThemeToggle, {
      'data-site-theme-toggle': 'true',
      toggleLabel: 'Thème sombre',
      lightLabel: 'Light',
      darkLabel: 'Dark',
    }),
  );

  const heroBadges = [
    renderToStaticMarkup(h(ds.Badge, { variant: 'solid', size: 'sm' }, manifest.system)),
    renderToStaticMarkup(h(ds.Badge, { variant: 'accent', size: 'sm' }, `WCAG 2.1 AA · min ${minContrast}:1`)),
    renderToStaticMarkup(h(ds.Badge, { variant: 'outline', size: 'sm' }, '0px · zéro ombre · hors-ligne')),
  ].join('');

  const heroActions = [
    renderToStaticMarkup(
      h(ds.Button, { variant: 'primary', size: 'md', asChild: true }, h('a', { href: './ai-manifest.json' }, 'ai-manifest.json')),
    ),
    renderToStaticMarkup(
      h(ds.Button, { variant: 'accent', size: 'md', asChild: true }, h('a', { href: './llms.txt' }, 'llms.txt')),
    ),
    renderToStaticMarkup(
      h(ds.Button, { variant: 'secondary', size: 'md', asChild: true }, h('a', { href: './BRAND-AGENT.md' }, 'BRAND-AGENT.md')),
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
      eyebrow: 'Polices Latin-only hors-ligne',
      title: 'Typographie Geist & Geist Mono',
      description: 'Polices Geist et Geist Mono Latin-only (woff2) servies localement via @optiond/ds/fonts.css sans requête réseau externe.',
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
      description: 'Devis OPCO, devis commercial agents IA, fiche synthèse Niveau 2, deck 16:9, logos vectoriels, formats sociaux, sous-titres ASS et presets FFmpeg.',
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
  const printTemplatesHtml = renderPrintTemplates(ds);
  const logosHtml = renderLogos(adaptiveSvgMarkup);
  const socialMediaHtml = renderSocialMedia(ds);
  const presetsHtml = renderFfmpegPresets(ds);
  const aiCardsHtml = renderAiCards(ds, { aiManifestRaw, llmsTxt, brandAgentMd });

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
            <h3 class="site-subsection-title">Gabarits Print (devis OPCO, devis agents IA, fiche Niveau 2 &amp; deck 16:9)</h3>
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
