import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRAND_DIR = path.join(REPO_ROOT, 'brand');
const LOGOS_DIR = path.join(BRAND_DIR, 'logos');
const TEMPLATES_DIR = path.join(BRAND_DIR, 'templates');
const MEDIA_DIR = path.join(BRAND_DIR, 'media');
const DS_CLI = path.join(REPO_ROOT, 'tools', 'ds-cli', 'bin', 'od-ds.mjs');
const MAX_FILE_BYTES = 512000;
const SVG_NAMESPACE_URL = 'http://www.w3.org/2000/svg';
const SIGNATURE = '— DAVID · DIGITAL —';
const WORDMARK_INVARIANTS = [
  /font-weight="700"/,
  /letter-spacing="-0\.04em"/,
  /'Geist'/,
  />Option<tspan[^>]*>\/D<\/tspan>/,
];
const MEDIA_SCRIPTS = ['ffmpeg-video-16x9.sh', 'ffmpeg-video-9x16.sh', 'ffmpeg-audio-loudness.sh'];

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

function listFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(entryPath));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }
  return files;
}

function ensureWorkspace(): void {
  if (!existsSync(path.join(REPO_ROOT, 'dist', 'tokens.css'))) {
    const build = run(process.execPath, [path.join('scripts', 'build.mjs')], REPO_ROOT, 120000);
    expect(build.status, build.stderr).toBe(0);
  }
  if (!existsSync(path.join(REPO_ROOT, 'tools', 'ds-cli', 'node_modules', 'playwright-core'))) {
    const install = run('npm', ['ci', '--no-audit', '--no-fund'], path.join(REPO_ROOT, 'tools', 'ds-cli'), 300000);
    expect(install.status, install.stderr).toBe(0);
  }
}

describe('brand assets', () => {
  beforeAll(() => {
    ensureWorkspace();
  });

  it('keeps every file under brand/ below 500 KB', () => {
    const files = listFiles(BRAND_DIR);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(statSync(file).size, file).toBeLessThan(MAX_FILE_BYTES);
    }
  });

  it('keeps every file under brand/ free of comments', () => {
    for (const file of listFiles(BRAND_DIR)) {
      const content = readFileSync(file, 'utf8');
      const name = path.basename(file);
      if (name.endsWith('.html') || name.endsWith('.svg')) {
        expect(content, file).not.toContain('<!--');
      }
      if (name.endsWith('.css')) {
        expect(content, file).not.toContain('/*');
      }
      if (name.endsWith('.ass')) {
        expect(content, file).not.toMatch(/^Comment:/im);
      }
      if (name.endsWith('.sh')) {
        const lines = content.split('\n');
        expect(lines[0], file).toBe('#!/usr/bin/env bash');
        for (const line of lines.slice(1)) {
          expect(line, file).not.toMatch(/(?:^|\s)#/);
        }
      }
    }
  });

  it('matches Option/D invariants for the light and dark wordmarks', () => {
    const light = readFileSync(path.join(LOGOS_DIR, 'optiond-logo-light.svg'), 'utf8');
    expect(light).toContain('fill="#0A0A0A"');
    expect(light).toContain('fill="#FF006E"');
    const dark = readFileSync(path.join(LOGOS_DIR, 'optiond-logo-dark.svg'), 'utf8');
    expect(dark).toContain('fill="#FFFFFF"');
    expect(dark).toContain('fill="#FF006E"');
    for (const pattern of WORDMARK_INVARIANTS) {
      expect(light, pattern.source).toMatch(pattern);
      expect(dark, pattern.source).toMatch(pattern);
    }
  });

  it('matches Option/D invariants for the square icon', () => {
    const icon = readFileSync(path.join(LOGOS_DIR, 'optiond-icon.svg'), 'utf8');
    expect(icon).toContain('viewBox="0 0 64 64"');
    expect(icon).toMatch(/<rect[^>]*fill="#0A0A0A"/);
    expect(icon).not.toMatch(/<rect[^>]*\brx=/);
    expect(icon).not.toMatch(/<rect[^>]*\bry=/);
    expect(icon).toMatch(/<text[^>]*fill="#FF006E"[^>]*>\/D<\/text>/);
    expect(icon).toMatch(/font-weight="700"/);
    expect(icon).toMatch(/letter-spacing="-0\.04em"/);
  });

  it('keeps the adaptive wordmark token-driven with zero hardcoded hex', () => {
    const adaptive = readFileSync(path.join(LOGOS_DIR, 'optiond-logo-adaptive.svg'), 'utf8');
    expect(adaptive).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
    expect(adaptive).toContain('currentColor');
    expect(adaptive).toContain('var(--od-brand-magenta, currentColor)');
    for (const pattern of WORDMARK_INVARIANTS) {
      expect(adaptive, pattern.source).toMatch(pattern);
    }
  });

  it('declares the Option/D print profiles, inline adaptive SVG wordmark, and signature in both templates', () => {
    const paper = readFileSync(path.join(TEMPLATES_DIR, 'paper-devis-opco.html'), 'utf8');
    expect(paper).toContain('data-theme="light"');
    expect(paper).toContain('data-print-profile="paper"');
    expect(paper).toContain(SIGNATURE);
    expect(paper).toContain('<svg class="od-quote-logo"');
    expect(paper).toContain('fill="var(--od-brand-magenta)">/D</tspan>');
    expect(paper).not.toContain('<img');
    const deck = readFileSync(path.join(TEMPLATES_DIR, 'deck-presentation.html'), 'utf8');
    expect(deck).toContain('data-theme="dark"');
    expect(deck).toContain('data-print-profile="deck"');
    expect(deck).toContain(SIGNATURE);
    expect(deck.match(/<svg class="od-deck-logo"/g)).toHaveLength(3);
    expect(deck).not.toContain('<img');
    expect(deck.match(/<section class="od-slide/g)).toHaveLength(3);
  });

  it('passes od-ds lint on every linted brand file', () => {
    const templateFiles = readdirSync(TEMPLATES_DIR)
      .filter((name) => name.endsWith('.html'))
      .map((name) => path.join('brand', 'templates', name));
    expect(templateFiles).toHaveLength(2);
    const mediaFiles = readdirSync(MEDIA_DIR)
      .filter((name) => name.startsWith('social-') && name.endsWith('.html'))
      .map((name) => path.join('brand', 'media', name));
    expect(mediaFiles).toHaveLength(3);
    const targets = [...templateFiles, ...mediaFiles, path.join('brand', 'logos', 'optiond-logo-adaptive.svg')];
    const result = run(process.execPath, [DS_CLI, 'lint', ...targets]);
    expect(result.status, result.stderr).toBe(0);
  });

  it('bundles the print templates into standalone offline HTML', () => {
    const tempDir = mkdtempSync(path.join(tmpdir(), 'od-brand-'));
    try {
      for (const template of ['paper-devis-opco.html', 'deck-presentation.html']) {
        const outputPath = path.join(tempDir, `${template.replace(/\.html$/, '')}.bundle.html`);
        const bundle = run(process.execPath, [
          DS_CLI,
          'bundle',
          path.join('brand', 'templates', template),
          '--out',
          outputPath,
        ]);
        expect(bundle.status, bundle.stderr).toBe(0);
        const bundled = readFileSync(outputPath, 'utf8');
        expect(bundled).toContain('data:font/woff2;base64,');
        expect(bundled).not.toMatch(/<script\b/i);
        const externalUrls = bundled.match(/https?:\/\/[^\s"'<>)]+/g) ?? [];
        const unexpected = externalUrls.filter((url) => url !== SVG_NAMESPACE_URL);
        expect(unexpected).toEqual([]);
      }
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('keeps every ffmpeg preset syntactically valid and executable', () => {
    for (const script of MEDIA_SCRIPTS) {
      const scriptPath = path.join(MEDIA_DIR, script);
      const syntax = run('bash', ['-n', scriptPath]);
      expect(syntax.status, syntax.stderr).toBe(0);
      expect(() => accessSync(scriptPath, constants.X_OK)).not.toThrow();
    }
  });

  it('dry-runs the 16:9 and 9:16 video presets', () => {
    const widescreen = run('bash', [
      path.join(MEDIA_DIR, 'ffmpeg-video-16x9.sh'),
      '--dry-run',
      'input.mp4',
      'output.mp4',
    ]);
    expect(widescreen.status, widescreen.stderr).toBe(0);
    expect(widescreen.stdout).toContain('scale=1920:1080');
    expect(widescreen.stdout).toContain('crop=1920:1080');
    expect(widescreen.stdout).toContain('libx264');
    expect(widescreen.stdout).toContain('-crf 18');
    expect(widescreen.stdout).toContain('yuv420p');
    expect(widescreen.stdout).toContain('+faststart');
    expect(widescreen.stdout).toContain('-c:a aac');
    expect(widescreen.stdout).toContain('-b:a 192k');
    expect(widescreen.stdout).toContain('loudnorm=I=-16:TP=-1:LRA=11');

    const vertical = run('bash', [
      path.join(MEDIA_DIR, 'ffmpeg-video-9x16.sh'),
      '--dry-run',
      '--subtitles',
      'brand/media/subtitles-optiond-9x16.ass',
      'input.mp4',
      'output.mp4',
    ]);
    expect(vertical.status, vertical.stderr).toBe(0);
    expect(vertical.stdout).toContain('scale=1080:1920');
    expect(vertical.stdout).toContain('crop=1080:1920');
    expect(vertical.stdout).toContain('ass=brand/media/subtitles-optiond-9x16.ass');
    expect(vertical.stdout).toContain('loudnorm=I=-14:TP=-1:LRA=11');

    const escaped = run('bash', [
      path.join(MEDIA_DIR, 'ffmpeg-video-16x9.sh'),
      '--dry-run',
      '--subtitles',
      "my:clip,v1's [draft].ass",
      '--',
      '-in.mp4',
      'out.mp4',
    ]);
    expect(escaped.status, escaped.stderr).toBe(0);
    expect(escaped.stdout).not.toContain("ass=my:clip,v1's [draft].ass");
    expect(escaped.stdout).toContain('-in.mp4');

    const emptyTrailing = run('bash', [
      path.join(MEDIA_DIR, 'ffmpeg-video-16x9.sh'),
      '--dry-run',
      'in.mp4',
      'out.mp4',
      '',
      '--bogus-flag',
    ]);
    expect(emptyTrailing.status).not.toBe(0);
  });

  it('maps every loudness profile and rejects unknown ones', () => {
    const scriptPath = path.join(MEDIA_DIR, 'ffmpeg-audio-loudness.sh');
    const expectations: Array<[string, string]> = [
      ['social', 'loudnorm=I=-14:TP=-1:LRA=11'],
      ['youtube', 'loudnorm=I=-16:TP=-1:LRA=11'],
      ['podcast', 'loudnorm=I=-19:TP=-1:LRA=11'],
    ];
    for (const [profile, filter] of expectations) {
      const result = run('bash', [scriptPath, '--dry-run', '--profile', profile, 'input.wav', 'output.m4a']);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain(filter);
      expect(result.stdout).toContain('-c:a aac');
      expect(result.stdout).toContain('-b:a 192k');
    }
    const invalid = run('bash', [scriptPath, '--dry-run', '--profile', 'spotify', 'input.wav', 'output.m4a']);
    expect(invalid.status).not.toBe(0);
  });

  it('ships valid 16:9 and 9:16 Option/D ASS subtitle presets', () => {
    const ass16 = readFileSync(path.join(MEDIA_DIR, 'subtitles-optiond.ass'), 'utf8');
    expect(ass16).toContain('ScriptType: v4.00+');
    expect(ass16).toContain('PlayResX: 1920');
    expect(ass16).toContain('PlayResY: 1080');
    expect(ass16).toMatch(/^Style: .+,Geist,/m);
    expect(ass16).toContain('&H00FFFFFF');
    expect(ass16).toContain('&H006E00FF');
    expect(ass16).toContain('Option{\\1c&H006E00FF&}/D{\\1c&H00FFFFFF&}');
    expect(ass16).toContain('&H260A0A0A');
    expect(ass16).toContain(SIGNATURE);

    const ass9 = readFileSync(path.join(MEDIA_DIR, 'subtitles-optiond-9x16.ass'), 'utf8');
    expect(ass9).toContain('ScriptType: v4.00+');
    expect(ass9).toContain('PlayResX: 1080');
    expect(ass9).toContain('PlayResY: 1920');
    expect(ass9).toContain('Option{\\1c&H006E00FF&}/D{\\1c&H00FFFFFF&}');
    expect(ass9).toContain(SIGNATURE);
  });
});
