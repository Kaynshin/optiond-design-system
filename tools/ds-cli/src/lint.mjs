import { readFile } from 'node:fs/promises';

const TOKEN_FILE_PATTERN = /(?:^|[\\/])(?:[^\\/]*\.)?tokens\.css$/i;
const HEX_COLOR_PATTERN = /(?<![0-9A-Za-z_&-])#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![0-9A-Za-z_-])/g;
const HREF_FRAGMENT_PREFIX = /(?:^|[\s<])(?:xlink:)?href\s*=\s*(?:"[^"]*|'[^']*)$/i;
const URL_FRAGMENT_PREFIX = /url\(\s*(?:"[^"]*|'[^']*|[^)'"\s]*)$/i;
const GOOGLE_FONTS_PATTERN = /fonts\.(?:googleapis|gstatic)\.com/gi;
const FORBIDDEN_SIGNATURE_PATTERN = /\bdavid\s*[·•|\-]\s*(?:design(?:\s*[·•|\-]\s*digital)?|digital\s*[·•|\-]\s*design)\b/gi;

function isTokenFile(filePath) {
  return TOKEN_FILE_PATTERN.test(filePath);
}

function isUrlFragment(line, index) {
  const prefix = line.slice(0, index);
  return HREF_FRAGMENT_PREFIX.test(prefix) || URL_FRAGMENT_PREFIX.test(prefix);
}

function scanPattern(line, pattern, predicate) {
  const matches = [];
  for (const match of line.matchAll(pattern)) {
    if (predicate && !predicate(match, line)) {
      continue;
    }
    matches.push({
      column: match.index + 1,
      match: match[0],
    });
  }
  return matches;
}

export const RULES = [
  {
    id: 'no-hardcoded-hex',
    message: 'Hardcoded hex color literal is forbidden outside CSS token files',
    scan(line, filePath) {
      if (isTokenFile(filePath)) {
        return [];
      }
      return scanPattern(line, HEX_COLOR_PATTERN, (match, sourceLine) => !isUrlFragment(sourceLine, match.index));
    },
  },
  {
    id: 'no-google-fonts',
    message: 'External Google Fonts reference is forbidden',
    scan(line) {
      return scanPattern(line, GOOGLE_FONTS_PATTERN);
    },
  },
  {
    id: 'no-forbidden-signature',
    message: 'Forbidden brand signature variant detected',
    scan(line) {
      return scanPattern(line, FORBIDDEN_SIGNATURE_PATTERN);
    },
  },
];

export function lintContent(content, filePath) {
  const lines = content.split(/\r?\n/);
  const violations = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    for (const rule of RULES) {
      const matches = rule.scan(line, filePath);
      for (const hit of matches) {
        violations.push({
          file: filePath,
          line: lineIndex + 1,
          column: hit.column,
          rule: rule.id,
          match: hit.match,
          message: rule.message,
        });
      }
    }
  }

  return violations;
}

export async function lintFiles(filePaths) {
  const violations = [];
  for (const filePath of filePaths) {
    const content = await readFile(filePath, 'utf8');
    violations.push(...lintContent(content, filePath));
  }
  return violations;
}
