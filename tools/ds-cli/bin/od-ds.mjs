#!/usr/bin/env node
import { bundleHtml } from '../src/bundle.mjs';
import { lintFiles } from '../src/lint.mjs';
import { renderPdf } from '../src/pdf.mjs';

const USAGE = [
  'Usage:',
  '  od-ds lint <file> [...files]',
  '  od-ds pdf <in.html> --out <out.pdf> [--profile paper|deck]',
  '  od-ds bundle <in.html> --out <standalone.html>',
].join('\n');

function parseArgs(argv, allowedFlags) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      positionals.push(token);
      continue;
    }

    const eqIndex = token.indexOf('=');
    const flagName = eqIndex === -1 ? token.slice(2) : token.slice(2, eqIndex);
    if (!allowedFlags.has(flagName)) {
      throw new Error(`Unknown option: --${flagName}`);
    }

    if (eqIndex !== -1) {
      flags[flagName] = token.slice(eqIndex + 1);
      continue;
    }

    const nextValue = argv[i + 1];
    if (!nextValue || nextValue.startsWith('--')) {
      throw new Error(`Missing value for option: --${flagName}`);
    }
    flags[flagName] = nextValue;
    i += 1;
  }

  return { positionals, flags };
}

async function runLint(argv) {
  const { positionals } = parseArgs(argv, new Set());
  if (positionals.length === 0) {
    throw new Error('lint requires at least one file path');
  }

  const violations = await lintFiles(positionals);
  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`${v.file}:${v.line}:${v.column} [${v.rule}] ${v.message} (${v.match})`);
    }
    return 1;
  }

  console.log(`OK: lint passed (${positionals.length} file${positionals.length === 1 ? '' : 's'})`);
  return 0;
}

async function runPdf(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['out', 'profile']));
  if (positionals.length !== 1) {
    throw new Error('pdf requires exactly one input HTML file');
  }

  const result = await renderPdf({
    inputPath: positionals[0],
    outputPath: flags.out,
    profile: flags.profile ?? 'paper',
  });
  console.log(`OK: wrote PDF (${result.profile}) -> ${result.outputPath}`);
  return 0;
}

async function runBundle(argv) {
  const { positionals, flags } = parseArgs(argv, new Set(['out']));
  if (positionals.length !== 1) {
    throw new Error('bundle requires exactly one input HTML file');
  }

  const result = await bundleHtml({
    inputPath: positionals[0],
    outputPath: flags.out,
  });
  console.log(`OK: wrote bundle -> ${result.outputPath}`);
  return 0;
}

const COMMANDS = {
  lint: runLint,
  pdf: runPdf,
  bundle: runBundle,
};

async function main() {
  const [command, ...rest] = process.argv.slice(2);

  if (command === '--help' || command === '-h') {
    console.log(USAGE);
    return 0;
  }

  if (!command || !Object.hasOwn(COMMANDS, command)) {
    console.error(command ? `Unknown command: ${command}` : 'Missing command');
    console.error(USAGE);
    return 1;
  }

  return COMMANDS[command](rest);
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  });
