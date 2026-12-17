import { forwardRef, type ButtonHTMLAttributes, type Ref } from 'react';
import { Slot } from './slot.js';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    asChild = false,
    type,
    className,
    children,
    ...rest
  },
  ref,
) {
  const classes = ['od-btn', `od-btn-${variant}`, `od-btn-${size}`, className]
    .filter(Boolean)
    .join(' ');

  if (asChild) {
    return (
      <Slot
        ref={ref as Ref<HTMLElement>}
        className={classes}
        {...(type !== undefined ? { type } : {})}
        {...rest}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button ref={ref} type={type ?? 'button'} className={classes} {...rest}>
      {children}
    </button>
  );
});

Button.displayName = 'Button';
