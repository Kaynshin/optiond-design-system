import type { HTMLAttributes } from 'react';

export type ContainerElement = 'div' | 'main' | 'section' | 'header' | 'footer';
export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: ContainerElement;
  size?: ContainerSize;
}

export function Container({
  as = 'div',
  size = 'lg',
  className,
  children,
  ...rest
}: ContainerProps) {
  const Tag = as;
  const classes = ['od-container', `od-container-${size}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
