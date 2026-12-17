import type { HTMLAttributes } from 'react';

export type SignatureElement = 'span' | 'p' | 'div' | 'footer';

export interface SignatureProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  as?: SignatureElement;
}

export const SIGNATURE_TEXT = '— DAVID · DIGITAL —';

export function Signature({ as = 'span', className, ...rest }: SignatureProps) {
  const Tag = as;
  const classes = ['od-signature', className].filter(Boolean).join(' ');

  return (
    <Tag className={classes} {...rest}>
      {SIGNATURE_TEXT}
    </Tag>
  );
}
