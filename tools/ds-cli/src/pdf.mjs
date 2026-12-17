import { existsSync } from 'node:fs';
import { mkdir, readFile, realpath, stat } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const VALID_PROFILES = new Set(['paper', 'deck']);

const PROFILE_PDF_OPTIONS = {
  paper: {
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
  },
  deck: {
    width: '16in',
    height: '9in',
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
    printBackground: true,
    preferCSSPageSize: true,
  },
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

function computeServeRoot(inputDir, repoRoot) {
  const resolvedInputDir = path.resolve(inputDir);
  const resolvedRepoRoot = path.resolve(repoRoot);
  const inputRoot = path.parse(resolvedInputDir).root;
  const repoRootPrefix = path.parse(resolvedRepoRoot).root;

  if (inputRoot !== repoRootPrefix) {
    return resolvedInputDir;
  }

  const inputParts = resolvedInputDir.slice(inputRoot.length).split(path.sep).filter(Boolean);
  const repoParts = resolvedRepoRoot.slice(repoRootPrefix.length).split(path.sep).filter(Boolean);
  const shared = [];

  for (let i = 0; i < Math.min(inputParts.length, repoParts.length); i += 1) {
    if (inputParts[i] !== repoParts[i]) {
      break;
    }
    shared.push(inputParts[i]);
  }

  if (shared.length === 0) {
    return resolvedInputDir;
  }

  return path.join(inputRoot, ...shared);
}

function isWithinRoot(candidatePath, rootPath) {
  const normalizedRoot = rootPath.endsWith(path.sep) ? rootPath : `${rootPath}${path.sep}`;
  return candidatePath === rootPath || candidatePath.startsWith(normalizedRoot);
}

async function startStaticServer(serveRoot) {
  const realServeRoot = await realpath(serveRoot);

  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const rawUrl = req.url ?? '/';
    const rawPathname = rawUrl.split('?')[0];
    let decodedPathname;
    try {
      decodedPathname = decodeURIComponent(rawPathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (decodedPathname.includes('\0')) {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    const relativeTarget = decodedPathname.replace(/^\/+/, '');
    const resolvedTarget = path.resolve(serveRoot, relativeTarget);

    if (!isWithinRoot(resolvedTarget, serveRoot)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let fileStats;
    try {
      fileStats = await stat(resolvedTarget);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    if (!fileStats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const realTarget = await realpath(resolvedTarget);
    if (!isWithinRoot(realTarget, realServeRoot)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    const ext = path.extname(realTarget).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const body = await readFile(realTarget);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;
  return { server, origin, port: address.port };
}

function buildLaunchEnv() {
  const env = { ...process.env };
  const libsDir = path.join(
    os.homedir(),
    '.cache',
    'ai-instructor-playwright-libs',
    'root',
    'usr',
    'lib',
    'x86_64-linux-gnu',
  );

  if (existsSync(libsDir)) {
    env.LD_LIBRARY_PATH = env.LD_LIBRARY_PATH ? `${libsDir}:${env.LD_LIBRARY_PATH}` : libsDir;
  }

  env.PLAYWRIGHT_BROWSERS_PATH =
    process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), '.cache', 'ms-playwright');

  return env;
}

function isAllowedRequest(urlString, allowedOrigin) {
  if (urlString.startsWith('data:') || urlString.startsWith('blob:')) {
    return true;
  }
  try {
    return new URL(urlString).origin === allowedOrigin;
  } catch {
    return false;
  }
}

function assertNoBlockedRequests(blockedRequests) {
  if (blockedRequests.length > 0) {
    throw new Error(`Blocked external network request(s): ${blockedRequests.join(', ')}`);
  }
}

export async function renderPdf({ inputPath, outputPath, profile = 'paper' }) {
  if (!VALID_PROFILES.has(profile)) {
    throw new Error(`Invalid profile "${profile}". Expected one of: paper, deck`);
  }
  if (!inputPath) {
    throw new Error('Missing required input HTML path');
  }
  if (!outputPath) {
    throw new Error('Missing required --out PDF path');
  }

  const resolvedInput = path.resolve(inputPath);
  const resolvedOutput = path.resolve(outputPath);

  const inputStats = await stat(resolvedInput);
  if (!inputStats.isFile()) {
    throw new Error(`Input path is not a file: ${resolvedInput}`);
  }

  const serveRoot = computeServeRoot(path.dirname(resolvedInput), REPO_ROOT);
  const relativeEntry = path
    .relative(serveRoot, resolvedInput)
    .split(path.sep)
    .map(encodeURIComponent)
    .join('/');

  let server;
  let browser;

  try {
    const started = await startStaticServer(serveRoot);
    server = started.server;
    const allowedOrigin = started.origin;
    const entryUrl = `${allowedOrigin}/${relativeEntry}`;

    browser = await chromium.launch({
      headless: true,
      env: buildLaunchEnv(),
    });

    const page = await browser.newPage();
    const blockedRequests = [];

    await page.route('**/*', async (route) => {
      const requestUrl = route.request().url();
      if (isAllowedRequest(requestUrl, allowedOrigin)) {
        await route.continue();
        return;
      }
      blockedRequests.push(requestUrl);
      await route.abort('blockedbyclient');
    });

    await page.goto(entryUrl, { waitUntil: 'load' });
    assertNoBlockedRequests(blockedRequests);

    await page.evaluate(() => document.fonts.ready);
    assertNoBlockedRequests(blockedRequests);

    await page.evaluate((activeProfile) => {
      document.documentElement.setAttribute('data-print-profile', activeProfile);
    }, profile);

    await page.emulateMedia({ media: 'print' });
    assertNoBlockedRequests(blockedRequests);

    await mkdir(path.dirname(resolvedOutput), { recursive: true });
    await page.pdf({
      path: resolvedOutput,
      ...PROFILE_PDF_OPTIONS[profile],
    });

    return { inputPath: resolvedInput, outputPath: resolvedOutput, profile };
  } finally {
    if (browser) {
      await browser.close();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  }
}
