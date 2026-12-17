import type { HTMLAttributes } from 'react';

export type WordmarkElement = 'span' | 'div' | 'a' | 'h1';
export type WordmarkSize = 'sm' | 'md' | 'lg';

export interface WordmarkProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  as?: WordmarkElement;
  size?: WordmarkSize;
  href?: string;
  target?: string;
  rel?: string;
}

export function Wordmark({
  as,
  size = 'md',
  href,
  target,
  rel,
  className,
  ...rest
}: WordmarkProps) {
  const Tag: WordmarkElement = as ?? (href !== undefined ? 'a' : 'span');
  const classes = ['od-wordmark', `od-wordmark-${size}`, className].filter(Boolean).join(' ');

  if (Tag === 'a') {
    return (
      <a href={href} target={target} rel={rel} className={classes} {...rest}>
        Option<span className="od-wordmark-accent">/D</span>
      </a>
    );
  }

  return (
    <Tag className={classes} {...rest}>
      Option<span className="od-wordmark-accent">/D</span>
    </Tag>
  );
}
