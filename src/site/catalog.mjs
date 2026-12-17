export const PRINT_TEMPLATES = [
  {
    title: 'Devis formation OPCO',
    badge: 'Profil paper · A4',
    description: 'Format A4, 10.5pt / 1.45, financement OPCO/Qualiopi, tableau tabulaire .od-num et mentions L.441-10.',
    href: './templates/devis-formation-opco.html',
    file: 'devis-formation-opco.html',
  },
  {
    title: 'Devis commercial agents IA',
    badge: 'Profil paper · A4',
    description: 'Prestations agents IA et automatisation, TVA 20 %, acompte, totaux B&W .od-totals et clauses L.441-10.',
    href: './templates/devis-commercial-agents.html',
    file: 'devis-commercial-agents.html',
  },
  {
    title: 'Fiche synthèse Niveau 2',
    badge: 'Profil paper · Dr House',
    description: 'Gabarit cognitif 16px / 1.55 / 65ch : BLUF en 1 phrase, 5 puces max, bloc « Quoi dire » et lien unique.',
    href: './templates/fiche-david.html',
    file: 'fiche-david.html',
  },
  {
    title: 'Présentation 16:9',
    badge: 'Profil deck · 16in × 9in',
    description: 'Diapositives plein cadre .od-slide sur fond sombre #0A0A0A, corps anti-halation #E4E4E7 et accent AA #FF1A7C.',
    href: './templates/deck-presentation.html',
    file: 'deck-presentation.html',
  },
];

export const LOGOS = [
  {
    label: 'Logo clair',
    file: 'optiond-logo-light.svg',
    href: './logos/optiond-logo-light.svg',
    stageTheme: 'light',
    inlineAdaptive: false,
  },
  {
    label: 'Logo sombre',
    file: 'optiond-logo-dark.svg',
    href: './logos/optiond-logo-dark.svg',
    stageTheme: 'dark',
    inlineAdaptive: false,
  },
  {
    label: 'Icône carrée /D',
    file: 'optiond-icon.svg',
    href: './logos/optiond-icon.svg',
    stageTheme: 'light',
    inlineAdaptive: false,
  },
  {
    label: 'Logo adaptatif (tokens)',
    file: 'optiond-logo-adaptive.svg',
    href: './logos/optiond-logo-adaptive.svg',
    stageTheme: '',
    inlineAdaptive: true,
  },
];

export const SOCIAL_MEDIA = [
  {
    title: 'OpenGraph 1200×630',
    badge: 'Social · OG',
    description: 'Carte de partage éditoriale sur grille Option/D.',
    href: './media/social-og-1200x630.html',
    actionLabel: 'Ouvrir l’aperçu',
  },
  {
    title: 'Carrousel LinkedIn 1080×1350',
    badge: 'Social · 4:5',
    description: 'Format vertical portrait pour publications pédagogiques.',
    href: './media/social-linkedin-carousel-1080x1350.html',
    actionLabel: 'Ouvrir l’aperçu',
  },
  {
    title: 'Miniature YouTube 1280×720',
    badge: 'Vidéo · 16:9',
    description: 'Gabarit sombre à fort contraste typographique.',
    href: './media/social-youtube-thumb-1280x720.html',
    actionLabel: 'Ouvrir l’aperçu',
  },
  {
    title: 'Sous-titres ASS 16:9',
    badge: 'Subtitles · 1920×1080',
    description: 'Styles Geist et accent #FF006E pour vidéos horizontales 16:9.',
    href: './media/subtitles-optiond.ass',
    actionLabel: 'Télécharger 16:9',
  },
  {
    title: 'Sous-titres ASS 9:16',
    badge: 'Subtitles · 1080×1920',
    description: 'Styles Geist et accent #FF006E calibrés pour formats verticaux 9:16.',
    href: './media/subtitles-optiond-9x16.ass',
    actionLabel: 'Télécharger 9:16',
  },
];

export const FFMPEG_PRESETS = [
  {
    name: 'ffmpeg-video-16x9.sh',
    spec: '1920×1080 · H.264 CRF 18 · -16 LUFS',
    href: './media/ffmpeg-video-16x9.sh',
    command: './brand/media/ffmpeg-video-16x9.sh --subtitles brand/media/subtitles-optiond.ass input.mp4 output.mp4',
  },
  {
    name: 'ffmpeg-video-9x16.sh',
    spec: '1080×1920 · H.264 CRF 18 · -14 LUFS',
    href: './media/ffmpeg-video-9x16.sh',
    command: './brand/media/ffmpeg-video-9x16.sh --subtitles brand/media/subtitles-optiond-9x16.ass input.mp4 output.mp4',
  },
  {
    name: 'ffmpeg-audio-loudness.sh',
    spec: 'AAC 192k · social (-14) / youtube (-16) / podcast (-19)',
    href: './media/ffmpeg-audio-loudness.sh',
    command: './brand/media/ffmpeg-audio-loudness.sh --profile youtube input.wav output.m4a',
  },
];

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} o`;
  }
  return `${(bytes / 1024).toFixed(2)} Ko`;
}

export function countLines(text) {
  const trimmed = text.trimEnd();
  return trimmed.length === 0 ? 0 : trimmed.split('\n').length;
}

export function resolveColorValue(tokenName, tokens, depth = 0) {
  if (depth > 6) {
    return null;
  }
  const raw = tokens[tokenName];
  if (!raw) {
    return null;
  }
  const refMatch = raw.match(/^var\(\s*(--od-[a-z0-9-]+)\s*\)$/i);
  if (refMatch) {
    return resolveColorValue(refMatch[1], tokens, depth + 1);
  }
  return /^(?:#[0-9a-f]{3,8}|rgba?\()/i.test(raw) ? raw : null;
}

export function parseContrastEntries(ratios) {
  const entries = [];
  for (const [key, ratio] of Object.entries(ratios)) {
    const match = key.match(/^(light|dark):(--od-[a-z0-9-]+)\/(--od-[a-z0-9-]+)$/i);
    if (!match) {
      continue;
    }
    entries.push({
      theme: match[1],
      fg: match[2],
      bg: match[3],
      ratio: Number(ratio),
    });
  }
  return entries;
}

export function indexContrastsByToken(entries) {
  const byToken = new Map();
  for (const entry of entries) {
    const existing = byToken.get(entry.fg) ?? [];
    existing.push(entry);
    byToken.set(entry.fg, existing);
  }
  return byToken;
}
