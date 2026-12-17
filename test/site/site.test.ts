import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const SITE_DIR = path.join(REPO_ROOT, 'site');
const SITE_SRC_DIR = path.join(REPO_ROOT, 'src', 'site');
const BUILD_SITE_SCRIPT = path.join(REPO_ROOT, 'scripts', 'build-site.mjs');
const DS_CLI = path.join(REPO_ROOT, 'tools', 'ds-cli', 'bin', 'od-ds.mjs');

const SIGNATURE = '— DAVID · DIGITAL —';
const FORBIDDEN_SIGNATURE_PATTERN =
  /\bdavid\s*[·•|\-]\s*(?:design(?:\s*[·•|\-]\s*digital)?|digital\s*[·•|\-]\s*design)\b/i;

const COMPONENT_NAMES = [
  'Wordmark',
  'Signature',
  'Button',
  'Input',
  'Card',
  'Badge',
  'SectionHeader',
  'ThemeToggle',
  'Callout',
  'Container',
];

const COMPONENT_CLASSES = [
  'od-wordmark',
  'od-signature',
  'od-btn',
  'od-input',
  'od-card',
  'od-badge',
  'od-section-header',
  'od-theme-toggle',
  'od-callout',
  'od-container',
];

interface BuildSiteResult {
  siteDir: string;
  htmlBytes: number;
  tokenCount: number;
  componentCount: number;
}

interface BuildSiteModule {
  buildSite: () => Promise<BuildSiteResult>;
}

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function run(command: string, args: string[], cwd: string = REPO_ROOT, timeout: number = 60000): RunResult {
  const result = spawnSync(command, args, { cwd, timeout, encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}

function ensureDistBuilt(): void {
  const required = [
    path.join(DIST_DIR, 'ai-manifest.json'),
    path.join(DIST_DIR, 'react', 'index.js'),
  ];
  if (required.some((filePath) => !existsSync(filePath))) {
    const build = run('npm', ['run', 'build'], REPO_ROOT, 120000);
    expect(build.status, build.stderr).toBe(0);
  }
}

function extractAssetRefs(html: string): string[] {
  const refs: string[] = [];
  const pattern = /\b(?:href|src)\s*=\s*"([^"]+)"/gi;
  for (const match of html.matchAll(pattern)) {
    const value = match[1];
    if (value) {
      refs.push(value);
    }
  }
  return refs;
}

function findJsComments(source: string): string[] {
  const scanner = ts.createScanner(ts.ScriptTarget.ES2022, false, ts.LanguageVariant.Standard, source);
  const comments: string[] = [];
  let token = scanner.scan();
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    if (
      token === ts.SyntaxKind.SingleLineCommentTrivia ||
      token === ts.SyntaxKind.MultiLineCommentTrivia
    ) {
      comments.push(scanner.getTokenText());
    }
    token = scanner.scan();
  }
  return comments;
}

describe('static showcase site generator', () => {
  let buildSummary: BuildSiteResult;

  beforeAll(async () => {
    ensureDistBuilt();
    const mod = (await import(pathToFileURL(BUILD_SITE_SCRIPT).href)) as BuildSiteModule;
    buildSummary = await mod.buildSite();
  });

  it('emits every expected showcase file, asset, font, logo, template, and media artifact', () => {
    expect(buildSummary.siteDir).toBe(SITE_DIR);
    expect(buildSummary.componentCount).toBe(10);
    expect(buildSummary.tokenCount).toBeGreaterThan(0);

    const expectedFiles = [
      'index.html',
      'ai-manifest.json',
      'llms.txt',
      'BRAND-AGENT.md',
      path.join('assets', 'tokens.css'),
      path.join('assets', 'components.css'),
      path.join('assets', 'print.css'),
      path.join('assets', 'fonts.css'),
      path.join('assets', 'site.css'),
      path.join('assets', 'site.js'),
    ];
    for (const rel of expectedFiles) {
      expect(existsSync(path.join(SITE_DIR, rel)), rel).toBe(true);
    }

    const woff2Files = readdirSync(path.join(SITE_DIR, 'assets', 'fonts')).filter((name) =>
      name.endsWith('.woff2'),
    );
    expect(woff2Files.sort()).toEqual(['geist-latin.woff2', 'geist-mono-latin.woff2']);

    const logoFiles = readdirSync(path.join(SITE_DIR, 'logos')).filter((name) =>
      name.endsWith('.svg'),
    );
    expect(logoFiles.sort()).toEqual([
      'optiond-icon.svg',
      'optiond-logo-adaptive.svg',
      'optiond-logo-dark.svg',
      'optiond-logo-light.svg',
    ]);

    const templateFiles = readdirSync(path.join(SITE_DIR, 'templates')).filter((name) =>
      name.endsWith('.html'),
    );
    expect(templateFiles.sort()).toEqual([
      'deck-presentation.html',
      'devis-commercial-agents.html',
      'devis-formation-opco.html',
      'fiche-david.html',
    ]);

    const mediaFiles = readdirSync(path.join(SITE_DIR, 'media'));
    expect(mediaFiles).toEqual(
      expect.arrayContaining([
        'social-og-1200x630.html',
        'social-linkedin-carousel-1080x1350.html',
        'social-youtube-thumb-1280x720.html',
        'subtitles-optiond.ass',
        'subtitles-optiond-9x16.ass',
        'ffmpeg-video-16x9.sh',
        'ffmpeg-video-9x16.sh',
        'ffmpeg-audio-loudness.sh',
      ]),
    );
  });

  it('copies AI manifests from dist/ verbatim', () => {
    for (const fileName of ['ai-manifest.json', 'llms.txt', 'BRAND-AGENT.md']) {
      const distContent = readFileSync(path.join(DIST_DIR, fileName), 'utf8');
      const siteContent = readFileSync(path.join(SITE_DIR, fileName), 'utf8');
      expect(siteContent, fileName).toBe(distContent);
    }
  });

  it('resolves every local href and src in site/index.html to an existing file inside site/', () => {
    const html = readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    const refs = extractAssetRefs(html);
    expect(refs.length).toBeGreaterThan(0);

    for (const ref of refs) {
      if (ref.startsWith('#')) {
        continue;
      }
      expect(ref, `external ref not allowed: ${ref}`).not.toMatch(/^(?:https?:)?\/\//i);
      const cleanRef = ref.split('#')[0]?.split('?')[0] ?? '';
      const resolved = path.resolve(SITE_DIR, cleanRef);
      expect(resolved.startsWith(`${SITE_DIR}${path.sep}`), ref).toBe(true);
      expect(existsSync(resolved), `broken local asset reference: ${ref}`).toBe(true);
    }
  });

  it('contains zero external HTTP/HTTPS asset references in site/index.html', () => {
    const html = readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
    expect(html).not.toMatch(/fonts\.googleapis\.com/i);
    expect(html).not.toMatch(/fonts\.gstatic\.com/i);
    expect(html).not.toMatch(/<(?:link|script|img)\b[^>]*(?:href|src)\s*=\s*["'](?:https?:)?\/\//i);
    expect(html).not.toMatch(/\b(?:href|src)\s*=\s*["']https?:\/\//i);
  });

  it('renders all 10 invariant components, key classes, and exact signature in site/index.html', () => {
    const html = readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');

    for (const componentName of COMPONENT_NAMES) {
      expect(html, `missing component name: ${componentName}`).toContain(componentName);
    }

    for (const className of COMPONENT_CLASSES) {
      expect(html, `missing component class: .${className}`).toMatch(
        new RegExp(`class="[^"]*\\b${className}\\b`),
      );
    }

    expect(html).toContain('class="od-hint"');
    expect(html).toContain('class="od-error"');
    expect(html).toContain('od-card-solid');
    expect(html).toContain('optiond-theme');
    expect(html).toMatch(/<a[^>]*class="[^"]*\bod-btn\b[^"]*"[^>]*>/);
    expect(html).toContain(SIGNATURE);
    expect(html).not.toMatch(FORBIDDEN_SIGNATURE_PATTERN);
    expect(html).not.toContain('<!--');
    expect(html).not.toContain('<img src="./logos/optiond-logo-adaptive.svg"');
    expect(html).toContain('fill="var(--od-brand-magenta, currentColor)">/D</tspan>');
  });

  it('passes od-ds lint on src/site/site.css and copied templates', () => {
    const siteCss = readFileSync(path.join(SITE_SRC_DIR, 'site.css'), 'utf8');
    expect(/@font-face\b/i.test(siteCss)).toBe(false);
    expect(/\b(?:box-shadow|drop-shadow|text-shadow)\b/i.test(siteCss)).toBe(false);
    expect(/\b(?:linear-gradient|radial-gradient|conic-gradient)\b/i.test(siteCss)).toBe(false);

    const templateTargets = readdirSync(path.join(SITE_DIR, 'templates'))
      .filter((name) => name.endsWith('.html'))
      .map((name) => path.join(SITE_DIR, 'templates', name));
    const mediaHtmlTargets = readdirSync(path.join(SITE_DIR, 'media'))
      .filter((name) => name.startsWith('social-') && name.endsWith('.html'))
      .map((name) => path.join(SITE_DIR, 'media', name));

    const lintResult = run(process.execPath, [
      DS_CLI,
      'lint',
      path.join(SITE_SRC_DIR, 'site.css'),
      ...templateTargets,
      ...mediaHtmlTargets,
    ]);
    expect(lintResult.status, lintResult.stderr).toBe(0);
  });

  it('rewrites copied HTML templates and social previews to point to ../assets/', () => {
    const htmlFiles = [
      ...readdirSync(path.join(SITE_DIR, 'templates'))
        .filter((name) => name.endsWith('.html'))
        .map((name) => path.join(SITE_DIR, 'templates', name)),
      ...readdirSync(path.join(SITE_DIR, 'media'))
        .filter((name) => name.endsWith('.html'))
        .map((name) => path.join(SITE_DIR, 'media', name)),
    ];

    expect(htmlFiles).toHaveLength(7);

    for (const filePath of htmlFiles) {
      const content = readFileSync(filePath, 'utf8');
      expect(content, filePath).toContain('../assets/tokens.css');
      expect(content, filePath).not.toContain('../../dist/');

      const dir = path.dirname(filePath);
      for (const ref of extractAssetRefs(content)) {
        if (ref.startsWith('#')) {
          continue;
        }
        const resolved = path.resolve(dir, ref);
        expect(existsSync(resolved), `${filePath} -> ${ref}`).toBe(true);
      }
    }
  });

  it('toggles theme state and updates copy feedback via site.js', async () => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark');

    document.body.innerHTML = `
      <button type="button" class="od-theme-toggle" data-site-theme-toggle="true" aria-pressed="false">
        <span class="od-theme-toggle-icon"></span>
        <span class="od-theme-toggle-label">Light</span>
      </button>
      <button type="button" class="site-copy-btn" data-copy="--od-primary-fg" data-copy-feedback="Copié">Copier</button>
    `;

    let copiedValue = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          copiedValue = text;
        },
      },
    });

    const scriptContent = readFileSync(path.join(SITE_DIR, 'assets', 'site.js'), 'utf8');
    window.eval(scriptContent);

    const toggle = document.querySelector<HTMLButtonElement>('[data-site-theme-toggle]');
    const copyButton = document.querySelector<HTMLButtonElement>('[data-copy]');
    expect(toggle).not.toBeNull();
    expect(copyButton).not.toBeNull();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(toggle?.getAttribute('aria-pressed')).toBe('false');

    toggle?.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('optiond-theme')).toBe('dark');
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');
    expect(toggle?.querySelector('.od-theme-toggle-label')?.textContent).toBe('Dark');

    toggle?.click();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('optiond-theme')).toBe('light');

    copyButton?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(copiedValue).toBe('--od-primary-fg');
    expect(copyButton?.dataset.copied).toBe('true');
    expect(copyButton?.textContent).toBe('Copié');
  });

  it('keeps zero comments across src/site/*, scripts/build-site.mjs, and test/site/site.test.ts', () => {
    const cssPath = path.join(SITE_SRC_DIR, 'site.css');
    const cssContent = readFileSync(cssPath, 'utf8');
    expect(cssContent, cssPath).not.toContain('/*');
    expect(cssContent, cssPath).not.toContain('*/');

    const codeFiles = [
      path.join(SITE_SRC_DIR, 'site.js'),
      path.join(SITE_SRC_DIR, 'catalog.mjs'),
      path.join(SITE_SRC_DIR, 'sections.mjs'),
      path.join(SITE_SRC_DIR, 'document.mjs'),
      BUILD_SITE_SCRIPT,
      path.join(REPO_ROOT, 'test', 'site', 'site.test.ts'),
    ];
    for (const filePath of codeFiles) {
      const content = readFileSync(filePath, 'utf8');
      expect(findJsComments(content), filePath).toEqual([]);
    }
  });
});
