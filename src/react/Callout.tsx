import type { HTMLAttributes, ReactNode } from 'react';

export type CalloutVariant = 'neutral' | 'accent' | 'contrast';

export interface CalloutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: CalloutVariant;
  eyebrow?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
}

export function Callout({
  variant = 'neutral',
  eyebrow,
  title,
  children,
  role = 'note',
  className,
  ...rest
}: CalloutProps) {
  const classes = ['od-callout', `od-callout-${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <div role={role} className={classes} {...rest}>
      {eyebrow ? <div className="od-callout-eyebrow">{eyebrow}</div> : null}
      {title ? <div className="od-callout-title">{title}</div> : null}
      {children ? <div className="od-callout-body">{children}</div> : null}
    </div>
  );
}
