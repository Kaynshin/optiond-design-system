import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = resolve(ROOT, 'src');
const ASSETS_FONTS_DIR = resolve(ROOT, 'assets', 'fonts');
const DIST_DIR = resolve(ROOT, 'dist');

const BUDGETS = {
  aiManifestBytes: 8192,
  llmsTxtBytes: 1536,
  brandAgentMaxLines: 150,
};

const BRAND = {
  name: 'Option/D',
  system: 'Éditorial — bis 2027',
  wordmark: {
    text: 'Option/D',
    accentSegment: '/D',
    accentColor: '#FF006E',
    fontFamily: 'Geist',
    fontWeight: 700,
    letterSpacing: '-0.04em',
  },
  accent: {
    brand: '#FF006E',
    aaLight: '#D60057',
    aaDark: '#FF1A7C',
  },
  canvas: {
    light: '#FFFFFF',
    dark: '#0A0A0A',
  },
  signature: '— DAVID · DIGITAL —',
  radius: '0px',
  forbidden: [
    'David · Design · Digital',
    'DAVID · DIGITAL · DESIGN',
    'fonts.googleapis.com',
    'fonts.gstatic.com',
    'Option D',
    'OPTION D',
    'box-shadow',
    'drop-shadow',
    'linear-gradient',
    'radial-gradient',
  ],
};

const PRINT_PROFILES = {
  paper: {
    selector: '[data-print-profile="paper"]',
    page: 'A4',
    margin: '16mm 14mm',
    canvas: '#FFFFFF',
    fg: '#0A0A0A',
    primaryFg: '#D60057',
  },
  deck: {
    selector: '[data-print-profile="deck"], .od-print-deck',
    page: '16in 9in',
    margin: '0',
    canvas: '#0A0A0A',
    fg: '#FFFFFF',
    primaryFg: '#FF1A7C',
    slideClass: '.od-slide',
  },
};

export const CONTRAST_CHECKS = [
  { theme: 'light', fg: '--od-fg', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg-strong', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg-body', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg-body-strong', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg-muted', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg-muted', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'light', fg: '--od-fg', bg: '--od-surface-hover', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-fg', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-fg', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-fg', bg: '--od-primary-tint', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-on-solid', bg: '--od-primary-solid', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-on-solid', bg: '--od-primary-solid-hover', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-ok', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-warn', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-danger', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-ok', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-warn', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'light', fg: '--od-status-danger', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-on-solid', bg: '--od-status-ok', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-on-solid', bg: '--od-status-warn', minRatio: 4.5 },
  { theme: 'light', fg: '--od-primary-on-solid', bg: '--od-status-danger', minRatio: 4.5 },
  { theme: 'light', fg: '--od-canvas', bg: '--od-btn-primary-hover', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-strong', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-body', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-body-strong', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-muted', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-muted', bg: '--od-surface-soft', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg-muted', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-fg', bg: '--od-surface-hover', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-primary-fg', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-primary-fg', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-primary-fg', bg: '--od-primary-tint', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-primary-on-solid', bg: '--od-primary-solid', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-primary-on-solid', bg: '--od-primary-solid-hover', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-ok', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-warn', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-danger', bg: '--od-canvas', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-ok', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-warn', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-status-danger', bg: '--od-surface-card', minRatio: 4.5 },
  { theme: 'dark', fg: '--od-canvas', bg: '--od-btn-primary-hover', minRatio: 4.5 },
];

const TAILWIND_NAMESPACE_RULES = [
  {
    match: (name) => name === '--od-font-sans',
    targets: () => ['--font-sans', '--font-od-sans'],
  },
  {
    match: (name) => name === '--od-font-mono',
    targets: () => ['--font-mono', '--font-od-mono'],
  },
  {
    match: (name) => name === '--od-radius',
    targets: () => ['--radius-od'],
  },
  {
    match: (name) => name.startsWith('--od-ease-'),
    targets: (name) => [`--ease-${name.slice('--od-ease-'.length)}`, `--ease-od-${name.slice('--od-ease-'.length)}`],
  },
  {
    match: (name) => name === '--od-nav-h' || name === '--od-sticky-top',
    targets: (name) => [`--spacing-${name.slice(2)}`],
  },
  {
    match: (name) => name.startsWith('--od-text-'),
    targets: (name) => [`--text-od-${name.slice('--od-text-'.length)}`],
  },
  {
    match: (name) => name.startsWith('--od-leading-'),
    targets: (name) => [`--leading-od-${name.slice('--od-leading-'.length)}`],
  },
  {
    match: (name) => name === '--od-measure',
    targets: () => ['--container-od-measure'],
  },
  {
    match: (name) => name.startsWith('--od-'),
    targets: (name) => [`--color-${name.slice(2)}`],
  },
];

function extractBlock(css, selectorPattern) {
  const match = css.match(selectorPattern);
  if (!match) {
    throw new Error(`Missing CSS block matching ${selectorPattern}`);
  }
  return match[1];
}

function parseCustomProperties(block) {
  const tokens = {};
  const propPattern = /(--od-[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  for (const match of block.matchAll(propPattern)) {
    tokens[match[1]] = match[2].trim();
  }
  return tokens;
}

export function parseTokensCss(css) {
  const lightBlock = extractBlock(css, /:root(?:\s*,\s*\[data-theme=["']light["']\])?\s*\{([\s\S]*?)\}/);
  const darkBlock = extractBlock(css, /\[data-theme=["']dark["']\]\s*,\s*\.dark\s*\{([\s\S]*?)\}/);
  return {
    light: parseCustomProperties(lightBlock),
    dark: parseCustomProperties(darkBlock),
  };
}

function resolveTokenValue(tokenOrColor, themeTokens, fallbackTokens, depth = 0) {
  if (depth > 8) {
    throw new Error(`Circular var() reference while resolving ${tokenOrColor}`);
  }
  if (!tokenOrColor.startsWith('--')) {
    return tokenOrColor;
  }
  const raw = themeTokens[tokenOrColor] ?? fallbackTokens[tokenOrColor];
  if (!raw) {
    throw new Error(`Missing token ${tokenOrColor}`);
  }
  const varMatch = raw.match(/^var\(\s*(--[a-z0-9-]+)\s*\)$/i);
  if (varMatch) {
    return resolveTokenValue(varMatch[1], themeTokens, fallbackTokens, depth + 1);
  }
  return raw;
}

export function parseColor(value) {
  const trimmed = value.trim();
  const hexShort = trimmed.match(/^#([0-9a-f]{3})$/i);
  if (hexShort) {
    const [r, g, b] = hexShort[1].split('').map((ch) => parseInt(ch + ch, 16));
    return { r, g, b, a: 1 };
  }
  const hexFull = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hexFull) {
    const hex = hexFull[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgbaMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
      a: rgbaMatch[4] === undefined ? 1 : Number(rgbaMatch[4]),
    };
  }
  throw new Error(`Unsupported color format: ${value}`);
}

function compositeOver(fg, bg) {
  const a = fg.a;
  return {
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
    a: 1,
  };
}

function channelToLinear(channel) {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb) {
  return 0.2126 * channelToLinear(rgb.r) + 0.7152 * channelToLinear(rgb.g) + 0.0722 * channelToLinear(rgb.b);
}

export function contrastRatio(fgInput, bgInput, baseInput) {
  const bgParsed = typeof bgInput === 'string' ? parseColor(bgInput) : bgInput;
  let bg = bgParsed;
  if (bgParsed.a < 1) {
    if (!baseInput) {
      throw new Error('Semi-transparent background requires an opaque base color');
    }
    const base = typeof baseInput === 'string' ? parseColor(baseInput) : baseInput;
    bg = compositeOver(bgParsed, base);
  }
  const fgParsed = typeof fgInput === 'string' ? parseColor(fgInput) : fgInput;
  const fg = fgParsed.a < 1 ? compositeOver(fgParsed, bg) : fgParsed;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function runContrastChecks(parsedTokens, checks = CONTRAST_CHECKS) {
  const results = [];
  const failures = [];

  for (const check of checks) {
    const themeTokens = parsedTokens[check.theme];
    if (!themeTokens) {
      throw new Error(`Unknown theme in contrast check: ${check.theme}`);
    }
    const canvasValue = resolveTokenValue('--od-canvas', themeTokens, parsedTokens.light);
    const fgValue = resolveTokenValue(check.fg, themeTokens, parsedTokens.light);
    const bgValue = resolveTokenValue(check.bg, themeTokens, parsedTokens.light);
    const rawRatio = contrastRatio(fgValue, bgValue, canvasValue);
    const ratio = Number(rawRatio.toFixed(2));
    const entry = {
      theme: check.theme,
      fg: check.fg,
      bg: check.bg,
      fgValue,
      bgValue,
      ratio,
      minRatio: check.minRatio,
      pass: rawRatio >= check.minRatio,
    };
    results.push(entry);
    if (!entry.pass) {
      failures.push(`${check.theme} ${check.fg} (${fgValue}) on ${check.bg} (${bgValue}): ${ratio}:1 < ${check.minRatio}:1`);
    }
  }

  if (failures.length > 0) {
    throw new Error(`WCAG AA contrast check failed:\n${failures.join('\n')}`);
  }

  return results;
}

function buildTailwindCss(lightTokens) {
  const mappings = [];
  for (const tokenName of Object.keys(lightTokens)) {
    const rule = TAILWIND_NAMESPACE_RULES.find((candidate) => candidate.match(tokenName));
    if (!rule) {
      throw new Error(`No Tailwind mapping rule for token ${tokenName}`);
    }
    for (const target of rule.targets(tokenName)) {
      mappings.push(`  ${target}: var(${tokenName});`);
    }
  }

  return [
    '@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));',
    '',
    '@theme inline {',
    ...mappings,
    '}',
    '',
  ].join('\n');
}

function buildAiManifest(pkg, parsedTokens, contrastResults) {
  const contrastSummary = {};
  for (const item of contrastResults) {
    contrastSummary[`${item.theme}:${item.fg}/${item.bg}`] = item.ratio;
  }

  const manifest = {
    name: pkg.name,
    version: pkg.version,
    system: BRAND.system,
    brand: BRAND,
    tokens: parsedTokens,
    contrast: {
      standard: 'WCAG 2.1 AA',
      minRatio: 4.5,
      ratios: contrastSummary,
    },
    exports: pkg.exports,
    printProfiles: PRINT_PROFILES,
  };

  return `${JSON.stringify(manifest)}\n`;
}

function buildLlmsTxt(pkg) {
  return [
    `# ${pkg.name} (${pkg.version})`,
    '',
    '> Option/D design system — Éditorial — bis 2027. Pure CSS `--od-*` tokens, Tailwind v4 preset, A4/16:9 print profiles, Latin-only offline Geist fonts. License `(MIT AND OFL-1.1)`, brand excluded (`TRADEMARKS.md`).',
    '',
    '## Invariants',
    `- Wordmark: \`${BRAND.wordmark.text}\` (\`${BRAND.wordmark.accentSegment}\` in \`${BRAND.wordmark.accentColor}\`, Geist 700, tracking \`${BRAND.wordmark.letterSpacing}\`)`,
    `- Accent: \`${BRAND.accent.brand}\` strictly for \`/D\`, rules, and borders; text/links use AA \`${BRAND.accent.aaLight}\` (light) / \`${BRAND.accent.aaDark}\` (dark); solid fills with \`#FFFFFF\` text must use \`${BRAND.accent.aaLight}\` (never \`#FF006E\`)`,
    `- Status (RGPD AA): \`--od-status-ok\`, \`--od-status-warn\`, \`--od-status-danger\`; Canvas \`${BRAND.canvas.light}\` / \`${BRAND.canvas.dark}\`, radius \`${BRAND.radius}\`, zero shadow/gradient`,
    `- Ergonomics (Dr House): body >= 16px / 1.55, A4 >= 10.5pt / 1.45, \`max-width: 65ch\`, 1-col \`< 640px\`, dark body \`#E4E4E7\` anti-halation, \`localStorage\` key \`optiond-theme\``,
    `- Signature: \`${BRAND.signature}\``,
    '',
    '## Exports',
    '- `@optiond/ds/tokens.css`, `tailwind.css`, `components.css`, `print.css`, `fonts.css` (Latin-only woff2)',
    '- `@optiond/ds/react`: 10 React 18/19 components (`ThemeToggle` uses `optiond-theme`)',
    '- `@optiond/ds/ai-manifest.json`, `llms.txt`, `BRAND-AGENT.md`',
    '',
    '## CLI (`tools/ds-cli`)',
    '- `od-ds lint <file>` | `od-ds pdf <in.html> --out <out.pdf> [--profile paper|deck]` | `od-ds bundle <in.html> --out <standalone.html>`',
    '',
  ].join('\n');
}

function buildBrandAgentMd(pkg, parsedTokens, contrastResults) {
  const minMeasured = Math.min(...contrastResults.map((item) => item.ratio)).toFixed(2);
  const lightRows = Object.entries(parsedTokens.light).map(
    ([key, lightVal]) => `| \`${key}\` | \`${lightVal}\` | \`${parsedTokens.dark[key] ?? 'inherited'}\` |`,
  );

  return [
    `# BRAND-AGENT — ${BRAND.name} (${pkg.name} ${pkg.version})`,
    '',
    `System: **${BRAND.system}**. Editorial contrast, sharp corners (\`0px\`), zero shadow, zero glow, zero gradient.`,
    '',
    '## Locked Invariants',
    `- **Wordmark**: \`${BRAND.wordmark.text}\` with \`${BRAND.wordmark.accentSegment}\` in \`${BRAND.wordmark.accentColor}\` (Geist 700, \`letter-spacing: ${BRAND.wordmark.letterSpacing}\`).`,
    `- **Accent**: \`${BRAND.accent.brand}\` is strictly reserved for \`/D\`, rules, and decorative borders. Text & links use WCAG AA \`${BRAND.accent.aaLight}\` (light) and \`${BRAND.accent.aaDark}\` (dark). Solid fills with \`#FFFFFF\` text must use \`${BRAND.accent.aaLight}\` (\`--od-primary-solid\`), never \`#FF006E\`.`,
    `- **RGPD Semantic Status**: \`--od-status-ok\`, \`--od-status-warn\`, \`--od-status-danger\` (WCAG AA validated in light and dark).`,
    `- **Cognitive Ergonomics (Dr House)**: web body \`>= 16px\` / \`1.55\` (\`--od-text-body\`, \`--od-leading-body\`), A4 print \`>= 10.5pt\` / \`1.45\` (\`--od-text-print\`, \`--od-leading-print\`), prose \`max-width: 65ch\` (\`--od-measure\`), 1-column \`< 640px\`, dark mode anti-halation body \`#E4E4E7\`.`,
    `- **Theme Storage & Fonts**: \`localStorage\` key \`optiond-theme\`. Offline Latin-only Geist & Geist Mono \`.woff2\` via \`@optiond/ds/fonts.css\` (zero external font calls).`,
    `- **Canvas & Geometry**: \`${BRAND.canvas.light}\` (light) / \`${BRAND.canvas.dark}\` (dark), \`--od-radius: 0px\`, signature \`${BRAND.signature}\`.`,
    `- **Accessibility & Legal**: WCAG 2.1 AA verified at build time (${contrastResults.length} pairs checked, min ${minMeasured}:1 >= 4.5:1). License \`(MIT AND OFL-1.1)\`; trademarks excluded per \`TRADEMARKS.md\`.`,
    '',
    '## Forbidden Mentions & Patterns',
    `- Never write: ${BRAND.forbidden.map((item) => `\`${item}\``).join(', ')}.`,
    '- Never use `#FF006E` for body text, small links, or solid backgrounds behind `#FFFFFF` text (fails WCAG AA).',
    '- Never import `@font-face` inside `tokens.css`; use `@optiond/ds/fonts.css` for offline bundles or Next.js `next/font`.',
    '',
    '## Token Reference',
    '| Token | Light (`:root`) | Dark (`[data-theme="dark"], .dark`) |',
    '| --- | --- | --- |',
    ...lightRows,
    '',
    '## Print Profiles (`@optiond/ds/print.css`)',
    '- **paper** (`[data-print-profile="paper"]`): A4, `16mm 14mm` margins, `#FFFFFF` canvas, `#0A0A0A` ink, `10.5pt` / `1.45`, `#D60057` primary fg.',
    '- **deck** (`[data-print-profile="deck"]`, `.od-print-deck`): `16in 9in`, `0` margin, `#0A0A0A` canvas, `#FFFFFF` ink, `#E4E4E7` body, `#FF1A7C` primary fg, `.od-slide`.',
    '',
    '## Exports & CLI',
    '- CSS: `@optiond/ds/tokens.css`, `@optiond/ds/tailwind.css`, `@optiond/ds/components.css`, `@optiond/ds/print.css`, `@optiond/ds/fonts.css`',
    '- React: `@optiond/ds/react` (`Wordmark`, `Signature`, `Button`, `Input`, `Card`, `Badge`, `SectionHeader`, `ThemeToggle`, `Callout`, `Container`)',
    '- AI: `@optiond/ds/ai-manifest.json`, `@optiond/ds/llms.txt`, `@optiond/ds/BRAND-AGENT.md`',
    '- CLI (`tools/ds-cli`): `od-ds lint <file>`, `od-ds pdf <in.html> --out <out.pdf> [--profile paper|deck]`, `od-ds bundle <in.html> --out <standalone.html>`',
    '',
  ].join('\n');
}

function assertBudgets(artifacts) {
  const manifestBytes = Buffer.byteLength(artifacts.aiManifest, 'utf8');
  if (manifestBytes >= BUDGETS.aiManifestBytes) {
    throw new Error(`ai-manifest.json budget exceeded: ${manifestBytes} bytes >= ${BUDGETS.aiManifestBytes} bytes`);
  }

  const llmsBytes = Buffer.byteLength(artifacts.llmsTxt, 'utf8');
  if (llmsBytes >= BUDGETS.llmsTxtBytes) {
    throw new Error(`llms.txt budget exceeded: ${llmsBytes} bytes >= ${BUDGETS.llmsTxtBytes} bytes`);
  }

  const brandAgentLines = artifacts.brandAgentMd.trimEnd().split('\n').length;
  if (brandAgentLines >= BUDGETS.brandAgentMaxLines) {
    throw new Error(`BRAND-AGENT.md line budget exceeded: ${brandAgentLines} lines >= ${BUDGETS.brandAgentMaxLines} lines`);
  }

  return { manifestBytes, llmsBytes, brandAgentLines };
}

export function validateComponentsCss(css) {
  const trimmed = css.trim();
  if (!/^@layer\s+components\s*\{[\s\S]*\}$/.test(trimmed)) {
    throw new Error('src/components.css must be fully wrapped inside @layer components { ... }');
  }
  if (/@font-face\b/i.test(css)) {
    throw new Error('src/components.css must not contain @font-face declarations');
  }
  const hexMatch = css.match(/(?<![0-9A-Za-z_&-])#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![0-9A-Za-z_-])/);
  if (hexMatch) {
    throw new Error(`src/components.css must not contain hardcoded hex colors (found ${hexMatch[0]})`);
  }
}

export function build() {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  const tokensCss = readFileSync(resolve(SRC_DIR, 'tokens.css'), 'utf8');
  const printCss = readFileSync(resolve(SRC_DIR, 'print.css'), 'utf8');
  const fontsCss = readFileSync(resolve(SRC_DIR, 'fonts.css'), 'utf8');
  const componentsCssPath = resolve(SRC_DIR, 'components.css');
  const componentsCss = existsSync(componentsCssPath) ? readFileSync(componentsCssPath, 'utf8') : null;

  if (/@font-face\b/i.test(tokensCss)) {
    throw new Error('src/tokens.css must not contain @font-face declarations');
  }
  if (componentsCss !== null) {
    validateComponentsCss(componentsCss);
  }

  const parsedTokens = parseTokensCss(tokensCss);
  const contrastResults = runContrastChecks(parsedTokens);

  const tailwindCss = buildTailwindCss(parsedTokens.light);
  const aiManifest = buildAiManifest(pkg, parsedTokens, contrastResults);
  const llmsTxt = buildLlmsTxt(pkg);
  const brandAgentMd = buildBrandAgentMd(pkg, parsedTokens, contrastResults);

  const metrics = assertBudgets({ aiManifest, llmsTxt, brandAgentMd });

  mkdirSync(DIST_DIR, { recursive: true });
  for (const owned of [
    'tokens.css',
    'print.css',
    'fonts.css',
    'tailwind.css',
    'components.css',
    'ai-manifest.json',
    'llms.txt',
    'BRAND-AGENT.md',
    'fonts',
  ]) {
    rmSync(resolve(DIST_DIR, owned), { recursive: true, force: true });
  }
  mkdirSync(resolve(DIST_DIR, 'fonts'), { recursive: true });

  writeFileSync(resolve(DIST_DIR, 'tokens.css'), tokensCss);
  writeFileSync(resolve(DIST_DIR, 'print.css'), printCss);
  writeFileSync(resolve(DIST_DIR, 'fonts.css'), fontsCss);
  writeFileSync(resolve(DIST_DIR, 'tailwind.css'), tailwindCss);
  if (componentsCss !== null) {
    writeFileSync(resolve(DIST_DIR, 'components.css'), componentsCss);
  }
  writeFileSync(resolve(DIST_DIR, 'ai-manifest.json'), aiManifest);
  writeFileSync(resolve(DIST_DIR, 'llms.txt'), llmsTxt);
  writeFileSync(resolve(DIST_DIR, 'BRAND-AGENT.md'), brandAgentMd);

  cpSync(ASSETS_FONTS_DIR, resolve(DIST_DIR, 'fonts'), { recursive: true });

  const minRatio = Math.min(...contrastResults.map((item) => item.ratio));
  console.log(`WCAG AA contrast: ${contrastResults.length}/${contrastResults.length} pairs passed (min ${minRatio.toFixed(2)}:1 >= 4.5:1)`);
  console.log(`dist/tokens.css: ${Buffer.byteLength(tokensCss, 'utf8')} bytes (${Object.keys(parsedTokens.light).length} light, ${Object.keys(parsedTokens.dark).length} dark tokens)`);
  console.log(`dist/tailwind.css: ${Buffer.byteLength(tailwindCss, 'utf8')} bytes`);
  if (componentsCss !== null) {
    console.log(`dist/components.css: ${Buffer.byteLength(componentsCss, 'utf8')} bytes`);
  }
  console.log(`dist/print.css: ${Buffer.byteLength(printCss, 'utf8')} bytes`);
  console.log(`dist/fonts.css: ${Buffer.byteLength(fontsCss, 'utf8')} bytes (+ fonts copied)`);
  console.log(`dist/ai-manifest.json: ${metrics.manifestBytes} / ${BUDGETS.aiManifestBytes} bytes`);
  console.log(`dist/llms.txt: ${metrics.llmsBytes} / ${BUDGETS.llmsTxtBytes} bytes`);
  console.log(`dist/BRAND-AGENT.md: ${metrics.brandAgentLines} / ${BUDGETS.brandAgentMaxLines} lines`);

  return { parsedTokens, contrastResults, metrics };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build();
}
