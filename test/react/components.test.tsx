import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef, forwardRef, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
} from '../../dist/react/index.js';

interface MockNextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

const MockNextLink = forwardRef<HTMLAnchorElement, MockNextLinkProps>(function MockNextLink(
  { href, children, ...rest },
  ref,
) {
  return (
    <a ref={ref} href={href} data-next-link="true" {...rest}>
      {children}
    </a>
  );
});

beforeEach(() => {
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.remove('dark');
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('SSR compatibility via renderToStaticMarkup', () => {
  it('renders all 10 components cleanly without DOM access errors', () => {
    const html = renderToStaticMarkup(
      <Container as="main" size="lg">
        <Wordmark as="h1" size="lg" />
        <SectionHeader
          index="01"
          eyebrow="Système"
          title="Composants invariants"
          description="Rendu serveur strict."
          actions={<Badge variant="accent">RSC</Badge>}
        />
        <Card as="article" variant="soft" padding="md">
          <Input id="ssr-email" label="Email" hint="Professionnel" />
          <Button variant="accent">Envoyer</Button>
          <Button asChild variant="secondary">
            <MockNextLink href="/docs">Documentation</MockNextLink>
          </Button>
          <ThemeToggle />
          <Callout variant="contrast" eyebrow="Invariant" title="Zéro ombre">
            Angles droits uniquement.
          </Callout>
        </Card>
        <Signature as="footer" />
      </Container>,
    );

    expect(html).toContain('Option<span class="od-wordmark-accent">/D</span>');
    expect(html).toContain('— DAVID · DIGITAL —');
    expect(html).toContain('data-next-link="true"');
    expect(html).toContain('od-theme-toggle');
    expect(html).toContain('role="note"');
  });
});

describe('Wordmark', () => {
  it('enforces the Option/D invariant with accented /D segment', () => {
    const { container } = render(<Wordmark size="lg" />);
    const root = container.firstElementChild;
    expect(root?.tagName).toBe('SPAN');
    expect(root?.textContent).toBe('Option/D');
    expect(root?.className).toContain('od-wordmark');
    expect(root?.className).toContain('od-wordmark-lg');

    const accent = root?.querySelector('.od-wordmark-accent');
    expect(accent?.textContent).toBe('/D');
  });

  it('renders as anchor when href is passed or as="a" is specified', () => {
    render(<Wordmark href="/" aria-label="Accueil Option/D" />);
    const link = screen.getByRole('link', { name: 'Accueil Option/D' });
    expect(link.getAttribute('href')).toBe('/');
    expect(link.textContent).toBe('Option/D');
  });

  it('supports polymorphic heading tag without leaking href', () => {
    render(<Wordmark as="h1" size="sm" />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Option/D');
    expect(heading.getAttribute('href')).toBeNull();
  });
});

describe('Signature', () => {
  it('renders the exact locked signature without Design', () => {
    const { container } = render(<Signature as="footer" className="custom-sig" />);
    const el = container.firstElementChild;
    expect(el?.tagName).toBe('FOOTER');
    expect(el?.textContent).toBe('— DAVID · DIGITAL —');
    expect(el?.textContent).not.toMatch(/design/i);
    expect(el?.className).toContain('od-signature');
    expect(el?.className).toContain('custom-sig');
  });
});

describe('Button', () => {
  it('defaults to type="button", applies variant/size classes, and forwards ref', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} variant="accent" size="lg">
        Démarrer
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Démarrer' });
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toContain('od-btn');
    expect(button.className).toContain('od-btn-accent');
    expect(button.className).toContain('od-btn-lg');
    expect(ref.current).toBe(button);
  });

  it('composes cleanly with Next.js-like Link via asChild without extra wrapper', () => {
    const callOrder: string[] = [];
    const buttonRef = createRef<HTMLButtonElement>();
    const linkRef = createRef<HTMLAnchorElement>();

    const handleButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      callOrder.push('button');
    };
    const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      callOrder.push('link');
    };

    const { container } = render(
      <Button
        ref={buttonRef}
        asChild
        variant="secondary"
        size="sm"
        className="from-button"
        style={{ letterSpacing: '0.02em', textTransform: 'uppercase' }}
        onClick={handleButtonClick}
      >
        <MockNextLink
          ref={linkRef}
          href="/formations"
          className="from-link"
          style={{ textTransform: 'none' }}
          onClick={handleLinkClick}
        >
          Voir les formations
        </MockNextLink>
      </Button>,
    );

    expect(container.querySelectorAll('button').length).toBe(0);
    const anchor = container.firstElementChild as HTMLAnchorElement;
    expect(anchor.tagName).toBe('A');
    expect(anchor.getAttribute('href')).toBe('/formations');
    expect(anchor.getAttribute('type')).toBeNull();
    expect(anchor.getAttribute('data-next-link')).toBe('true');
    expect(anchor.className).toContain('od-btn');
    expect(anchor.className).toContain('od-btn-secondary');
    expect(anchor.className).toContain('od-btn-sm');
    expect(anchor.className).toContain('from-button');
    expect(anchor.className).toContain('from-link');
    expect(anchor.style.letterSpacing).toBe('0.02em');
    expect(anchor.style.textTransform).toBe('none');
    expect(linkRef.current).toBe(anchor);
    expect(buttonRef.current as unknown).toBe(anchor);

    fireEvent.click(anchor);
    expect(callOrder).toEqual(['link', 'button']);
  });

  it('disables asChild links with aria-disabled, tabIndex -1, and blocked clicks', () => {
    const childClick = vi.fn();
    const { container } = render(
      <Button asChild disabled>
        <MockNextLink href="/formations" onClick={childClick}>
          Indisponible
        </MockNextLink>
      </Button>,
    );

    const anchor = container.firstElementChild as HTMLAnchorElement;
    expect(anchor.tagName).toBe('A');
    expect(anchor.getAttribute('disabled')).toBeNull();
    expect(anchor.getAttribute('aria-disabled')).toBe('true');
    expect(anchor.getAttribute('tabindex')).toBe('-1');

    const clicked = fireEvent.click(anchor);
    expect(clicked).toBe(false);
    expect(childClick).not.toHaveBeenCalled();
  });

  it('throws a clear error when asChild receives a non-element child', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() =>
        render(<Button asChild>{'texte brut'}</Button>),
      ).toThrow(/Slot requires a single valid React element child/);
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe('Input', () => {
  it('links label, hint, error, aria-invalid, and aria-describedby when id is provided', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <Input
        ref={ref}
        id="work-email"
        size="lg"
        label="Adresse email"
        hint="Utilisée pour la convention OPCO"
        error="Format invalide"
        className="field-outer"
        inputClassName="input-inner"
      />,
    );

    const input = screen.getByLabelText('Adresse email');
    expect(input.id).toBe('work-email');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('work-email-error work-email-hint');
    expect(input.className).toContain('od-input');
    expect(input.className).toContain('od-input-lg');
    expect(input.className).toContain('od-input-invalid');
    expect(input.className).toContain('input-inner');
    expect(ref.current).toBe(input);

    const errorEl = screen.getByRole('alert');
    expect(errorEl.id).toBe('work-email-error');
    expect(errorEl.textContent).toBe('Format invalide');
    expect(document.getElementById('work-email-hint')?.textContent).toBe(
      'Utilisée pour la convention OPCO',
    );
  });

  it('wraps in label.od-field when label is passed without id', () => {
    const { container } = render(<Input label="Entreprise" placeholder="Option/D" />);
    const wrapper = container.firstElementChild;
    expect(wrapper?.tagName).toBe('LABEL');
    expect(wrapper?.className).toContain('od-field');

    const input = screen.getByLabelText('Entreprise');
    expect(input.getAttribute('placeholder')).toBe('Option/D');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('renders a bare input with aria-invalid when invalid is set without label/hint/error', () => {
    const { container } = render(<Input invalid className="bare-class" aria-label="SIRET" />);
    const input = container.firstElementChild as HTMLInputElement;
    expect(input.tagName).toBe('INPUT');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('od-input');
    expect(input.className).toContain('bare-class');
  });
  it('preserves grammar and spelling aria-invalid tokens on Input', () => {
    const { container } = render(<Input aria-invalid="spelling" aria-label="Texte" />);
    const input = container.firstElementChild as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('spelling');
  });
});

describe('Card', () => {
  it('renders polymorphic element with variant and padding classes', () => {
    const { container } = render(
      <Card as="article" variant="interactive" padding="lg">
        Contenu éditorial
      </Card>,
    );
    const card = container.firstElementChild;
    expect(card?.tagName).toBe('ARTICLE');
    expect(card?.className).toContain('od-card');
    expect(card?.className).toContain('od-card-interactive');
    expect(card?.className).toContain('od-card-pad-lg');
    expect(card?.textContent).toBe('Contenu éditorial');
  });

  it('supports solid variant with od-card-solid class', () => {
    const { container } = render(
      <Card variant="solid" padding="sm">
        Mise en avant AA
      </Card>,
    );
    const card = container.firstElementChild;
    expect(card?.tagName).toBe('DIV');
    expect(card?.className).toContain('od-card');
    expect(card?.className).toContain('od-card-solid');
    expect(card?.className).toContain('od-card-pad-sm');
    expect(card?.textContent).toBe('Mise en avant AA');
  });
});

describe('Badge', () => {
  it('renders variant and size classes', () => {
    const { container } = render(
      <Badge variant="solid" size="sm">
        Qualiopi
      </Badge>,
    );
    const badge = container.firstElementChild;
    expect(badge?.tagName).toBe('SPAN');
    expect(badge?.className).toContain('od-badge');
    expect(badge?.className).toContain('od-badge-solid');
    expect(badge?.className).toContain('od-badge-sm');
    expect(badge?.textContent).toBe('Qualiopi');
  });
});

describe('SectionHeader', () => {
  it('renders heading level, index, eyebrow, description, actions, and alignment', () => {
    const { container } = render(
      <SectionHeader
        as="h3"
        align="between"
        index="02"
        eyebrow="Catalogue"
        title="Formations IA"
        description="Haute-Savoie et sur-mesure."
        actions={<Button size="sm">Réserver</Button>}
      />,
    );

    const header = container.firstElementChild;
    expect(header?.className).toContain('od-section-header');
    expect(header?.className).toContain('od-section-header-between');
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Formations IA');
    expect(header?.querySelector('.od-section-header-index')?.textContent).toBe('02');
    expect(header?.querySelector('.od-section-header-eyebrow')?.textContent).toBe('Catalogue');
    expect(header?.querySelector('.od-section-header-description')?.textContent).toBe(
      'Haute-Savoie et sur-mesure.',
    );
    expect(screen.getByRole('button', { name: 'Réserver' })).toBeTruthy();
  });
});

describe('ThemeToggle', () => {
  it('toggles document theme, .dark class, aria-pressed, and localStorage in uncontrolled mode', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('optiond-theme')).toBe('dark');

    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('optiond-theme')).toBe('light');
  });

  it('respects defaultTheme="dark" when storage and document theme are unset', () => {
    render(<ThemeToggle defaultTheme="dark" />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('hydrates from custom storageKey when present', () => {
    window.localStorage.setItem('custom-key', 'dark');
    render(<ThemeToggle storageKey="custom-key" />);
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('supports controlled mode with onThemeChange callback', () => {
    const onThemeChange = vi.fn();
    const { rerender } = render(
      <ThemeToggle theme="light" onThemeChange={onThemeChange} />,
    );
    const button = screen.getByRole('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(button);
    expect(onThemeChange).toHaveBeenCalledTimes(1);
    expect(onThemeChange).toHaveBeenCalledWith('dark');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    rerender(<ThemeToggle theme="dark" onThemeChange={onThemeChange} />);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('keeps stable aria-label, custom visible labels, and syncs multiple uncontrolled toggles', () => {
    render(
      <div>
        <ThemeToggle lightLabel="Clair" darkLabel="Sombre" toggleLabel="Thème sombre" />
        <ThemeToggle lightLabel="Clair" darkLabel="Sombre" toggleLabel="Thème sombre" />
      </div>,
    );
    const buttons = screen.getAllByRole('button', { name: 'Thème sombre' });
    expect(buttons).toHaveLength(2);
    expect(buttons[0]?.textContent).toContain('Clair');
    expect(buttons[1]?.textContent).toContain('Clair');

    fireEvent.click(buttons[0]!);
    expect(buttons[0]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1]?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0]?.textContent).toContain('Sombre');
    expect(buttons[1]?.textContent).toContain('Sombre');
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Thème sombre');
  });
});

describe('Callout', () => {
  it('defaults to role="note" and renders eyebrow, title, and body', () => {
    render(
      <Callout variant="accent" eyebrow="Note" title="Contraste AA">
        Vérifié au build.
      </Callout>,
    );
    const callout = screen.getByRole('note');
    expect(callout.className).toContain('od-callout');
    expect(callout.className).toContain('od-callout-accent');
    expect(callout.querySelector('.od-callout-eyebrow')?.textContent).toBe('Note');
    expect(callout.querySelector('.od-callout-title')?.textContent).toBe('Contraste AA');
    expect(callout.querySelector('.od-callout-body')?.textContent).toBe('Vérifié au build.');
  });
});

describe('Container', () => {
  it('renders polymorphic landmark with size class', () => {
    const { container } = render(
      <Container as="section" size="xl">
        Grille éditoriale
      </Container>,
    );
    const el = container.firstElementChild;
    expect(el?.tagName).toBe('SECTION');
    expect(el?.className).toContain('od-container');
    expect(el?.className).toContain('od-container-xl');
    expect(el?.textContent).toBe('Grille éditoriale');
  });
});
