import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BUILD_MODULE_URL = pathToFileURL(resolve(ROOT, 'scripts', 'build.mjs')).href;
const LINT_MODULE_URL = pathToFileURL(resolve(ROOT, 'tools', 'ds-cli', 'src', 'lint.mjs')).href;

interface ParsedTokens {
  light: Record<string, string>;
  dark: Record<string, string>;
}

interface ContrastResult {
  theme: 'light' | 'dark';
  fg: string;
  bg: string;
  fgValue: string;
  bgValue: string;
  ratio: number;
  minRatio: number;
  pass: boolean;
}

interface BuildModule {
  contrastRatio: (fg: string, bg: string, base?: string) => number;
  parseTokensCss: (css: string) => ParsedTokens;
  runContrastChecks: (tokens: ParsedTokens) => ContrastResult[];
}

interface LintViolation {
  file: string;
  line: number;
  column: number;
  rule: string;
  match: string;
  message: string;
}

interface LintModule {
  lintContent: (content: string, filePath: string) => LintViolation[];
}

let buildMod: BuildModule;
let lintMod: LintModule;

beforeAll(async () => {
  buildMod = (await import(BUILD_MODULE_URL)) as BuildModule;
  lintMod = (await import(LINT_MODULE_URL)) as LintModule;
});

describe('WCAG AA contrast invariants', () => {
  it('enforces #FFFFFF on #D60057 pass and #FFFFFF on #FF006E fail', () => {
    expect(buildMod.contrastRatio('#FFFFFF', '#D60057')).toBeGreaterThanOrEqual(4.5);
    expect(buildMod.contrastRatio('#FFFFFF', '#FF006E')).toBeLessThan(4.5);
  });

  it('validates light/dark accent, anti-halation body, and RGPD status tokens', () => {
    const tokensCss = readFileSync(resolve(ROOT, 'src', 'tokens.css'), 'utf8');
    const parsed = buildMod.parseTokensCss(tokensCss);

    expect(buildMod.contrastRatio('#D60057', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(buildMod.contrastRatio('#D60057', '#FAFAFA')).toBeGreaterThanOrEqual(4.5);
    expect(buildMod.contrastRatio('#FF1A7C', '#0A0A0A')).toBeGreaterThanOrEqual(4.5);
    expect(buildMod.contrastRatio('#E4E4E7', '#0A0A0A')).toBeGreaterThanOrEqual(4.5);

    expect(parsed.dark['--od-fg-body']).toBe('#E4E4E7');
    expect(parsed.dark['--od-fg-body-strong']).toBe('#E4E4E7');
    expect(parsed.dark['--od-primary-on-solid']).toBe('#FFFFFF');

    for (const statusToken of ['--od-status-ok', '--od-status-warn', '--od-status-danger']) {
      const lightColor = parsed.light[statusToken];
      const darkColor = parsed.dark[statusToken];
      expect(lightColor).toBeDefined();
      expect(darkColor).toBeDefined();
      expect(buildMod.contrastRatio(lightColor!, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
      expect(buildMod.contrastRatio(lightColor!, '#FAFAFA')).toBeGreaterThanOrEqual(4.5);
      expect(buildMod.contrastRatio('#FFFFFF', lightColor!)).toBeGreaterThanOrEqual(4.5);
      expect(buildMod.contrastRatio(darkColor!, '#0A0A0A')).toBeGreaterThanOrEqual(4.5);
      expect(buildMod.contrastRatio(darkColor!, '#141414')).toBeGreaterThanOrEqual(4.5);
    }

    const results = buildMod.runContrastChecks(parsed);
    expect(results.length).toBeGreaterThanOrEqual(43);
    expect(results.every((item) => item.pass)).toBe(true);
  });
});

describe('Latin-only offline fonts and RGPD lint guardrails', () => {
  it('ships only geist-latin.woff2 and geist-mono-latin.woff2 in assets/fonts and dist/fonts', () => {
    const expectedWoff2 = ['geist-latin.woff2', 'geist-mono-latin.woff2'];

    for (const dir of [resolve(ROOT, 'assets', 'fonts'), resolve(ROOT, 'dist', 'fonts')]) {
      const entries = readdirSync(dir);
      const woff2Files = entries.filter((name) => name.endsWith('.woff2')).sort();
      expect(woff2Files).toEqual(expectedWoff2);
      expect(entries).toContain('LICENSE-OFL.txt');
    }

    for (const cssPath of [resolve(ROOT, 'src', 'fonts.css'), resolve(ROOT, 'dist', 'fonts.css')]) {
      const css = readFileSync(cssPath, 'utf8');
      const faceCount = (css.match(/@font-face\b/g) ?? []).length;
      expect(faceCount).toBe(2);
      expect(css).toContain('./fonts/geist-latin.woff2');
      expect(css).toContain('./fonts/geist-mono-latin.woff2');
      expect(css).not.toMatch(/U\+0400|U\+0460|U\+1EA0|U\+0102/i);
    }
  });

  it('rejects both fonts.gstatic.com and fonts.googleapis.com in od-ds lint', () => {
    const gstaticViolations = lintMod.lintContent(
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
      'page.html',
    );
    expect(gstaticViolations).toHaveLength(1);
    expect(gstaticViolations[0]?.rule).toBe('no-google-fonts');
    expect(gstaticViolations[0]?.match).toBe('fonts.gstatic.com');

    const googleApisViolations = lintMod.lintContent(
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist">',
      'page.html',
    );
    expect(googleApisViolations).toHaveLength(1);
    expect(googleApisViolations[0]?.rule).toBe('no-google-fonts');
    expect(googleApisViolations[0]?.match).toBe('fonts.googleapis.com');

    const cleanViolations = lintMod.lintContent(
      '<link rel="preload" href="./fonts/geist-latin.woff2" as="font" type="font/woff2">',
      'page.html',
    );
    expect(cleanViolations).toEqual([]);
  });
});

describe('Security, legal metadata, and public package whitelist', () => {
  it('enforces dual SPDX license, public publishConfig, and strict files whitelist in package.json', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')) as {
      license?: string;
      publishConfig?: { access?: string };
      files?: string[];
    };

    expect(pkg.license).toBe('(MIT AND OFL-1.1)');
    expect(pkg.publishConfig?.access).toBe('public');
    expect(pkg.files).toEqual(['dist', 'README.md', 'LICENSE', 'TRADEMARKS.md']);

    for (const forbidden of ['.claude', 'brand', 'tools', 'consumers.json']) {
      expect(pkg.files).not.toContain(forbidden);
    }
  });

  it('ships TRADEMARKS.md with explicit exclusion clause and excludes .claude/ from git', () => {
    const trademarksPath = resolve(ROOT, 'TRADEMARKS.md');
    expect(existsSync(trademarksPath)).toBe(true);

    const trademarks = readFileSync(trademarksPath, 'utf8');
    expect(trademarks).toContain('MIT');
    expect(trademarks).toContain('OFL-1.1');
    expect(trademarks).toContain('Option/D');
    expect(trademarks).toContain('#FF006E');
    expect(trademarks).toContain('brand/logos/');
    expect(trademarks).toContain('— DAVID · DIGITAL —');

    const gitignore = readFileSync(resolve(ROOT, '.gitignore'), 'utf8');
    expect(gitignore.split(/\r?\n/)).toContain('.claude/');

    const trackedClaude = execFileSync('git', ['ls-files', '.claude'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    expect(trackedClaude).toBe('');
  });
});
