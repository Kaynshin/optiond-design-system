import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ASSET_MIME_TYPES = {
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const EXTERNAL_URL_PATTERN = /^(?:https?:)?\/\//i;
const SKIPPABLE_URL_PATTERN = /^(?:data:|blob:|#)/i;
const CSS_IMPORT_PATTERN = /@import\s+(?:url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s'"]+))\s*\)|"([^"]+)"|'([^']+)')([^;]*);/gi;
const CSS_URL_PATTERN = /url\(\s*(?:"([^"]+)"|'([^']+)'|([^)\s'"]+))\s*\)/gi;
const STYLE_TAG_PATTERN = /<style\b([^>]*)>([\s\S]*?)<\/style>/gi;
const LINK_TAG_PATTERN = /<link\b([^>]*?)\/?>/gi;
const IMG_TAG_PATTERN = /<img\b([^>]*?)\/?>/gi;
const ATTRIBUTE_PATTERN = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const RESPONSIVE_BASE_STYLE =
  '<style data-od-bundle-base>@media screen { html { box-sizing: border-box; } *, *::before, *::after { box-sizing: inherit; } img, svg { max-width: 100%; height: auto; } } @media print { * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }</style>';

function isExternalUrl(value) {
  return EXTERNAL_URL_PATTERN.test(value.trim());
}

function isSkippableUrl(value) {
  return SKIPPABLE_URL_PATTERN.test(value.trim());
}

function stripQueryAndHash(value) {
  return value.trim().split(/[?#]/)[0];
}

function assertNotExternal(url, context) {
  if (isExternalUrl(url)) {
    throw new Error(`External asset URL forbidden in ${context}: ${url.trim()}`);
  }
}

async function replaceAsync(input, pattern, replacer) {
  const matches = Array.from(input.matchAll(pattern));
  if (matches.length === 0) {
    return input;
  }

  let cursor = 0;
  const chunks = [];

  for (const match of matches) {
    chunks.push(input.slice(cursor, match.index));
    chunks.push(await replacer(match));
    cursor = match.index + match[0].length;
  }

  chunks.push(input.slice(cursor));
  return chunks.join('');
}

function parseAttributes(attrText) {
  const attributes = [];
  for (const match of attrText.matchAll(ATTRIBUTE_PATTERN)) {
    const rawName = match[1];
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    const hasValue = match[2] !== undefined || match[3] !== undefined || match[4] !== undefined;
    attributes.push({
      name: rawName.toLowerCase(),
      rawName,
      value,
      hasValue,
    });
  }
  return attributes;
}

function getAttribute(attributes, name) {
  return attributes.find((attr) => attr.name === name);
}

function escapeAttributeValue(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function serializeAttributes(attributes) {
  return attributes
    .map((attr) => (attr.hasValue ? `${attr.rawName}="${escapeAttributeValue(attr.value)}"` : attr.rawName))
    .join(' ');
}

async function fileToDataUri(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = ASSET_MIME_TYPES[ext];
  if (!mime) {
    throw new Error(`Unsupported local asset extension "${ext}" for ${filePath}`);
  }
  const bytes = await readFile(filePath);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

async function inlineCss(cssText, baseDir, visited) {
  const withImports = await replaceAsync(cssText, CSS_IMPORT_PATTERN, async (match) => {
    const rawUrl = (match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5] ?? '').trim();
    const media = (match[6] ?? '').trim();
    assertNotExternal(rawUrl, 'CSS @import');

    const importedPath = path.resolve(baseDir, stripQueryAndHash(rawUrl));
    if (visited.has(importedPath)) {
      return '';
    }

    const nextVisited = new Set(visited);
    nextVisited.add(importedPath);
    const importedContent = await readFile(importedPath, 'utf8');
    const inlined = await inlineCss(importedContent, path.dirname(importedPath), nextVisited);
    return media ? `@media ${media} {\n${inlined}\n}` : inlined;
  });

  return replaceAsync(withImports, CSS_URL_PATTERN, async (match) => {
    const rawUrl = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (!rawUrl || isSkippableUrl(rawUrl)) {
      return match[0];
    }
    assertNotExternal(rawUrl, 'CSS url()');

    const assetPath = path.resolve(baseDir, stripQueryAndHash(rawUrl));
    const ext = path.extname(assetPath).toLowerCase();
    if (!ASSET_MIME_TYPES[ext]) {
      return match[0];
    }

    const dataUri = await fileToDataUri(assetPath);
    return `url("${dataUri}")`;
  });
}

function inlineSvgElement(svgSource, imgAttrs) {
  const cleaned = svgSource
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>\s*/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>\s*/gi, '')
    .trim();

  if (/<script\b/i.test(cleaned)) {
    return null;
  }

  const svgMatch = cleaned.match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>$/i);
  if (!svgMatch) {
    return null;
  }

  const svgAttrs = parseAttributes(svgMatch[1]);
  const svgInner = svgMatch[2];
  const transferableNames = ['id', 'class', 'style', 'width', 'height'];

  for (const attrName of transferableNames) {
    const fromImg = getAttribute(imgAttrs, attrName);
    if (!fromImg || !fromImg.value) {
      continue;
    }
    const existing = getAttribute(svgAttrs, attrName);
    if (!existing) {
      svgAttrs.push({
        name: attrName,
        rawName: attrName,
        value: fromImg.value,
        hasValue: true,
      });
    } else if (attrName === 'class') {
      existing.value = `${existing.value} ${fromImg.value}`.trim();
    } else if (attrName === 'style') {
      existing.value = `${existing.value.replace(/;\s*$/, '')}; ${fromImg.value}`.trim();
    } else {
      existing.value = fromImg.value;
    }
  }

  const altAttr = getAttribute(imgAttrs, 'alt');
  if (altAttr && altAttr.value && !getAttribute(svgAttrs, 'aria-label')) {
    if (!getAttribute(svgAttrs, 'role')) {
      svgAttrs.push({ name: 'role', rawName: 'role', value: 'img', hasValue: true });
    }
    svgAttrs.push({ name: 'aria-label', rawName: 'aria-label', value: altAttr.value, hasValue: true });
  }

  const serialized = serializeAttributes(svgAttrs);
  return `<svg${serialized ? ` ${serialized}` : ''}>${svgInner}</svg>`;
}

function ensureResponsiveBaseStyle(html) {
  if (html.includes('data-od-bundle-base')) {
    return html;
  }
  if (/@media\s+screen\b/i.test(html) && /@media\s+print\b/i.test(html)) {
    return html;
  }
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${RESPONSIVE_BASE_STYLE}\n</head>`);
  }
  return `${RESPONSIVE_BASE_STYLE}\n${html}`;
}

export async function bundleHtml({ inputPath, outputPath }) {
  if (!inputPath) {
    throw new Error('Missing required input HTML path');
  }
  if (!outputPath) {
    throw new Error('Missing required --out HTML path');
  }

  const resolvedInput = path.resolve(inputPath);
  const resolvedOutput = path.resolve(outputPath);
  const htmlDir = path.dirname(resolvedInput);

  let html = await readFile(resolvedInput, 'utf8');

  html = await replaceAsync(html, STYLE_TAG_PATTERN, async (match) => {
    const styleAttrs = match[1];
    const cssBody = match[2];
    const inlinedCss = await inlineCss(cssBody, htmlDir, new Set());
    return `<style${styleAttrs}>${inlinedCss}</style>`;
  });

  html = await replaceAsync(html, LINK_TAG_PATTERN, async (match) => {
    const attrs = parseAttributes(match[1]);
    const relAttr = getAttribute(attrs, 'rel');
    const hrefAttr = getAttribute(attrs, 'href');

    if (!relAttr || !relAttr.value.toLowerCase().split(/\s+/).includes('stylesheet')) {
      if (hrefAttr && isExternalUrl(hrefAttr.value)) {
        assertNotExternal(hrefAttr.value, '<link>');
      }
      return match[0];
    }

    if (!hrefAttr || !hrefAttr.value) {
      return match[0];
    }

    assertNotExternal(hrefAttr.value, '<link rel="stylesheet">');

    const cssPath = path.resolve(htmlDir, stripQueryAndHash(hrefAttr.value));
    const cssContent = await readFile(cssPath, 'utf8');
    const inlinedCss = await inlineCss(cssContent, path.dirname(cssPath), new Set([cssPath]));
    const mediaAttr = getAttribute(attrs, 'media');
    const body = mediaAttr && mediaAttr.value ? `@media ${mediaAttr.value} {\n${inlinedCss}\n}` : inlinedCss;
    return `<style>\n${body}\n</style>`;
  });

  html = await replaceAsync(html, IMG_TAG_PATTERN, async (match) => {
    const attrs = parseAttributes(match[1]);
    const srcAttr = getAttribute(attrs, 'src');
    if (!srcAttr || !srcAttr.value || isSkippableUrl(srcAttr.value)) {
      return match[0];
    }

    assertNotExternal(srcAttr.value, '<img src>');

    const imgPath = path.resolve(htmlDir, stripQueryAndHash(srcAttr.value));
    const ext = path.extname(imgPath).toLowerCase();

    if (ext === '.svg') {
      const svgSource = await readFile(imgPath, 'utf8');
      const inlineSvg = inlineSvgElement(svgSource, attrs);
      if (inlineSvg) {
        return inlineSvg;
      }
    }

    const dataUri = await fileToDataUri(imgPath);
    srcAttr.value = dataUri;
    srcAttr.hasValue = true;
    return `<img ${serializeAttributes(attrs)}>`;
  });

  html = ensureResponsiveBaseStyle(html);

  await mkdir(path.dirname(resolvedOutput), { recursive: true });
  await writeFile(resolvedOutput, html, 'utf8');

  return { inputPath: resolvedInput, outputPath: resolvedOutput };
}
