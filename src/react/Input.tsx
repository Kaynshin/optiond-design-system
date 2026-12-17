import { forwardRef, type InputHTMLAttributes } from 'react';

export type InputSize = 'sm' | 'md' | 'lg';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: InputSize;
  label?: string;
  hint?: string;
  error?: string;
  invalid?: boolean;
  inputClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    size = 'md',
    label,
    hint,
    error,
    invalid,
    id,
    className,
    inputClassName,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const isInvalid = Boolean(invalid || error || ariaInvalid === true || ariaInvalid === 'true');
  const hintId = id && hint ? `${id}-hint` : undefined;
  const errorId = id && error ? `${id}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, hintId].filter(Boolean).join(' ') || undefined;

  const hasFieldWrapper = Boolean(label || hint || error);
  const inputClasses = [
    'od-input',
    `od-input-${size}`,
    isInvalid ? 'od-input-invalid' : undefined,
    !hasFieldWrapper ? className : undefined,
    inputClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const inputElement = (
    <input
      ref={ref}
      id={id}
      className={inputClasses}
      aria-invalid={isInvalid ? true : ariaInvalid}
      aria-describedby={describedBy}
      {...rest}
    />
  );

  if (!hasFieldWrapper) {
    return inputElement;
  }

  const fieldClasses = ['od-field', className].filter(Boolean).join(' ');

  if (label && !id) {
    return (
      <label className={fieldClasses}>
        <span className="od-label">{label}</span>
        {inputElement}
        {hint ? <span className="od-hint">{hint}</span> : null}
        {error ? (
          <span className="od-error" role="alert">
            {error}
          </span>
        ) : null}
      </label>
    );
  }

  return (
    <div className={fieldClasses}>
      {label ? (
        <label htmlFor={id} className="od-label">
          {label}
        </label>
      ) : null}
      {inputElement}
      {hint ? (
        <span id={hintId} className="od-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={errorId} className="od-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
