import type { HTMLAttributes, ReactNode } from 'react';

export type SectionHeaderHeading = 'h1' | 'h2' | 'h3';
export type SectionHeaderAlign = 'left' | 'between';

export interface SectionHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode;
  eyebrow?: ReactNode;
  index?: string;
  description?: ReactNode;
  actions?: ReactNode;
  as?: SectionHeaderHeading;
  align?: SectionHeaderAlign;
}

export function SectionHeader({
  title,
  eyebrow,
  index,
  description,
  actions,
  as = 'h2',
  align = 'left',
  className,
  ...rest
}: SectionHeaderProps) {
  const Heading = as;
  const classes = [
    'od-section-header',
    `od-section-header-${align}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      <div className="od-section-header-main">
        {index || eyebrow ? (
          <div className="od-section-header-meta">
            {index ? <span className="od-section-header-index">{index}</span> : null}
            {eyebrow ? <span className="od-section-header-eyebrow">{eyebrow}</span> : null}
          </div>
        ) : null}
        <Heading className="od-section-header-title">{title}</Heading>
        {description ? (
          <div className="od-section-header-description">{description}</div>
        ) : null}
      </div>
      {actions ? <div className="od-section-header-actions">{actions}</div> : null}
    </div>
  );
}
