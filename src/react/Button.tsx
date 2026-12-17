import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type Ref } from 'react';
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
    disabled,
    tabIndex,
    onClick,
    'aria-disabled': ariaDisabled,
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
    const handleDisabledClick = (event: MouseEvent<HTMLElement>) => {
      event.preventDefault();
      event.stopPropagation();
    };

    return (
      <Slot
        ref={ref as Ref<HTMLElement>}
        className={classes}
        aria-disabled={disabled ? (ariaDisabled ?? true) : ariaDisabled}
        tabIndex={disabled ? (tabIndex ?? -1) : tabIndex}
        onClick={disabled ? handleDisabledClick : (onClick as unknown as ((event: MouseEvent<HTMLElement>) => void) | undefined)}
        {...(type !== undefined ? { type } : {})}
        {...rest}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={disabled}
      tabIndex={tabIndex}
      aria-disabled={ariaDisabled}
      onClick={onClick}
      className={classes}
      {...rest}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
