import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST_REACT_DIR = resolve(ROOT, 'dist', 'react');
const DIST_COMPONENTS_CSS = resolve(ROOT, 'dist', 'components.css');

const EXPECTED_MODULES = [
  'index',
  'slot',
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

function compileConsumerFixture(source: string): ts.Diagnostic[] {
  const dir = mkdtempSync(join(tmpdir(), 'optiond-ds-consumer-'));
  try {
    const entryPath = join(dir, 'consumer.tsx');
    writeFileSync(entryPath, source, 'utf8');

    const program = ts.createProgram([entryPath], {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      jsx: ts.JsxEmit.ReactJSX,
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      typeRoots: [resolve(ROOT, 'node_modules', '@types')],
    });

    return [
      ...ts.getPreEmitDiagnostics(program),
    ].filter((diag) => diag.file?.fileName === entryPath);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('dist/react build artifacts', () => {
  it('emits individual .js and .d.ts files for every module', () => {
    for (const moduleName of EXPECTED_MODULES) {
      expect(existsSync(resolve(DIST_REACT_DIR, `${moduleName}.js`))).toBe(true);
      expect(existsSync(resolve(DIST_REACT_DIR, `${moduleName}.d.ts`))).toBe(true);
    }
  });

  it('places the use client directive exclusively on line 1 of ThemeToggle.js', () => {
    const jsFiles = readdirSync(DIST_REACT_DIR).filter((file) => file.endsWith('.js'));
    expect(jsFiles.length).toBeGreaterThanOrEqual(EXPECTED_MODULES.length);

    for (const file of jsFiles) {
      const content = readFileSync(resolve(DIST_REACT_DIR, file), 'utf8');
      const hasDirective = /['"]use client['"]/.test(content);
      if (file === 'ThemeToggle.js') {
        expect(hasDirective).toBe(true);
        expect(/^['"]use client['"];?/.test(content.trimStart())).toBe(true);
      } else {
        expect(hasDirective).toBe(false);
      }
    }
  });
});

describe('dist/components.css invariants', () => {
  it('is fully wrapped in @layer components and respects all visual invariants', () => {
    const css = readFileSync(DIST_COMPONENTS_CSS, 'utf8');
    const trimmed = css.trim();

    expect(/^@layer\s+components\s*\{[\s\S]*\}$/.test(trimmed)).toBe(true);
    expect(/@font-face\b/i.test(css)).toBe(false);
    expect(
      /(?<![0-9A-Za-z_&-])#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![0-9A-Za-z_-])/.test(
        css,
      ),
    ).toBe(false);
    expect(/\b(box-shadow|drop-shadow|text-shadow)\b/i.test(css)).toBe(false);
    expect(/\b(linear-gradient|radial-gradient|conic-gradient)\b/i.test(css)).toBe(false);
    expect(css).toContain('var(--od-radius)');
    expect(css).toContain('var(--od-brand-magenta)');
    expect(css).toContain('var(--od-primary-on-solid)');
    expect(css).toContain('outline: 2px solid var(--od-primary-fg)');
    expect(css).toContain('.od-card-solid');
    expect(css).toContain('.od-card-solid a');
    expect(css).toContain('.od-card-solid .od-prose');
    expect(css).toContain('outline-color: var(--od-primary-on-solid)');
    expect(css).toContain('.od-prose');
    expect(css).toContain('.od-num');
    expect(css).toContain('.od-totals');
    expect(css).toContain('.od-status-ok');
    expect(css).toContain('.od-status-warn');
    expect(css).toContain('.od-status-danger');
    expect(css).toContain('max-width: 640px');
  });

  it('resets root font-size on deck print profile so 1rem remains 16px', () => {
    const printCss = readFileSync(resolve(ROOT, 'dist', 'print.css'), 'utf8');
    const deckSection = printCss.slice(printCss.indexOf(':root[data-print-profile="deck"]'));
    expect(deckSection).toContain('font-size: 16px;');
    expect(deckSection).toContain('line-height: var(--od-leading-body);');
  });
});

describe('typed consumer TSX compilation', () => {
  it('compiles a strict consumer importing all 10 components and prop types', () => {
    const distIndexImport = resolve(DIST_REACT_DIR, 'index.js').replaceAll('\\', '/');
    const diagnostics = compileConsumerFixture(`
      import type {
        BadgeProps,
        ButtonProps,
        CalloutProps,
        CardProps,
        ContainerProps,
        InputProps,
        SectionHeaderProps,
        SignatureProps,
        Theme,
        ThemeToggleProps,
        WordmarkProps,
      } from '${distIndexImport}';
      import {
        Badge,
        Button,
        Callout,
        Card,
        Container,
        Input,
        SectionHeader,
        Signature,
        ThemeToggle,
        Wordmark,
      } from '${distIndexImport}';

      export function DemoPage(props: { theme: Theme }) {
        const wordmarkProps: WordmarkProps = { as: 'a', href: '/', size: 'lg' };
        const signatureProps: SignatureProps = { as: 'footer' };
        const buttonProps: ButtonProps = { variant: 'accent', size: 'md' };
        const inputProps: InputProps = { size: 'sm', label: 'Nom', error: 'Requis' };
        const cardProps: CardProps = { as: 'article', variant: 'soft', padding: 'md' };
        const solidCardProps: CardProps = { variant: 'solid', padding: 'sm' };
        const badgeProps: BadgeProps = { variant: 'solid', size: 'sm' };
        const headerProps: SectionHeaderProps = { title: 'Titre', index: '01', align: 'between' };
        const toggleProps: ThemeToggleProps = { theme: props.theme, onThemeChange: () => {} };
        const calloutProps: CalloutProps = { variant: 'contrast', title: 'Attention' };
        const containerProps: ContainerProps = { as: 'main', size: 'lg' };

        return (
          <Container {...containerProps}>
            <Wordmark {...wordmarkProps} />
            <SectionHeader {...headerProps} />
            <Card {...cardProps}>
              <Badge {...badgeProps}>Nouveau</Badge>
              <Input {...inputProps} />
              <Button {...buttonProps}>Valider</Button>
              <ThemeToggle {...toggleProps} />
              <Callout {...calloutProps}>Corps</Callout>
              <Card {...solidCardProps}>Accent solide</Card>
            </Card>
            <Signature {...signatureProps} />
          </Container>
        );
      }
    `);

    expect(
      diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')),
    ).toEqual([]);
  });

  it('rejects invalid variant props in strict consumer TSX', () => {
    const distIndexImport = resolve(DIST_REACT_DIR, 'index.js').replaceAll('\\', '/');
    const diagnostics = compileConsumerFixture(`
      import { Button } from '${distIndexImport}';
      export const invalid = <Button variant="rainbow">Nope</Button>;
    `);

    expect(diagnostics.length).toBeGreaterThan(0);
  });
});
