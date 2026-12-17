import type { HTMLAttributes } from 'react';

export type CardElement = 'div' | 'article' | 'section';
export type CardVariant = 'default' | 'soft' | 'interactive' | 'solid';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: CardElement;
  variant?: CardVariant;
  padding?: CardPadding;
}

export function Card({
  as = 'div',
  variant = 'default',
  padding = 'md',
  className,
  children,
  ...rest
}: CardProps) {
  const Tag = as;
  const classes = [
    'od-card',
    `od-card-${variant}`,
    `od-card-pad-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
