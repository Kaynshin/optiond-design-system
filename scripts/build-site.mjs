import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderHtmlDocument } from '../src/site/document.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_DIR = resolve(ROOT, 'dist');
const BRAND_DIR = resolve(ROOT, 'brand');
const SITE_SRC_DIR = resolve(ROOT, 'src', 'site');
const SITE_DIR = resolve(ROOT, 'site');

function assertExists(targetPath, hint) {
  if (!existsSync(targetPath)) {
    throw new Error(`Missing required input: ${targetPath}${hint ? ` (${hint})` : ''}`);
  }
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
  assertExists(resolve(BRAND_DIR, 'logos', 'optiond-logo-adaptive.svg'));
  assertExists(resolve(BRAND_DIR, 'templates'));
  assertExists(resolve(BRAND_DIR, 'media'));

  const aiManifestRaw = readFileSync(resolve(DIST_DIR, 'ai-manifest.json'), 'utf8');
  const llmsTxt = readFileSync(resolve(DIST_DIR, 'llms.txt'), 'utf8');
  const brandAgentMd = readFileSync(resolve(DIST_DIR, 'BRAND-AGENT.md'), 'utf8');
  const adaptiveSvgMarkup = readFileSync(
    resolve(BRAND_DIR, 'logos', 'optiond-logo-adaptive.svg'),
    'utf8',
  );
  const manifest = JSON.parse(aiManifestRaw);

  const reactEntryUrl = pathToFileURL(resolve(DIST_DIR, 'react', 'index.js')).href;
  const ds = await import(reactEntryUrl);

  const html = renderHtmlDocument({
    ds,
    manifest,
    llmsTxt,
    aiManifestRaw,
    brandAgentMd,
    adaptiveSvgMarkup,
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
