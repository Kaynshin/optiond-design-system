import {
  Fragment,
  cloneElement,
  forwardRef,
  isValidElement,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

export type SlotProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode;
  [key: string]: unknown;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null): (() => void) | void {
  if (typeof ref === 'function') {
    const cleanup = ref(value);
    return typeof cleanup === 'function' ? cleanup : undefined;
  }
  if (ref !== null && ref !== undefined && typeof ref === 'object' && 'current' in ref) {
    (ref as { current: T | null }).current = value;
  }
}

function mergeRefs<T>(
  first: Ref<T> | undefined,
  second: Ref<T> | undefined,
): Ref<T> | undefined {
  if (!first) {
    return second;
  }
  if (!second) {
    return first;
  }
  return (node: T | null) => {
    const firstCleanup = assignRef(first, node);
    const secondCleanup = assignRef(second, node);
    if (firstCleanup || secondCleanup) {
      return () => {
        if (firstCleanup) {
          firstCleanup();
        } else {
          assignRef(first, null);
        }
        if (secondCleanup) {
          secondCleanup();
        } else {
          assignRef(second, null);
        }
      };
    }
  };
}

function getElementRef(element: ReactElement): Ref<unknown> | undefined {
  const props = element.props as Record<string, unknown>;
  const propsDescriptor = Object.getOwnPropertyDescriptor(props, 'ref');
  if (propsDescriptor && !propsDescriptor.get) {
    return props.ref as Ref<unknown> | undefined;
  }
  const elementDescriptor = Object.getOwnPropertyDescriptor(element, 'ref');
  if (elementDescriptor && !elementDescriptor.get) {
    return (element as unknown as { ref?: Ref<unknown> }).ref;
  }
  return undefined;
}

function isEventHandler(key: string, value: unknown): value is (...args: unknown[]) => void {
  return /^on[A-Z]/.test(key) && typeof value === 'function';
}

function mergeProps(
  slotProps: Record<string, unknown>,
  childProps: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...slotProps, ...childProps };

  for (const key of Object.keys(slotProps)) {
    const slotValue = slotProps[key];
    const childValue = childProps[key];

    if (key === 'className') {
      const classes = [slotValue, childValue].filter(
        (value): value is string => typeof value === 'string' && value.length > 0,
      );
      if (classes.length > 0) {
        merged[key] = classes.join(' ');
      }
      continue;
    }

    if (key === 'style') {
      if (slotValue && childValue) {
        merged[key] = {
          ...(slotValue as CSSProperties),
          ...(childValue as CSSProperties),
        };
      } else {
        merged[key] = childValue ?? slotValue;
      }
      continue;
    }

    if (isEventHandler(key, slotValue) && isEventHandler(key, childValue)) {
      const isDisabledClick =
        key === 'onClick' &&
        (slotProps['aria-disabled'] === true || slotProps['aria-disabled'] === 'true');
      merged[key] = isDisabledClick
        ? (...args: unknown[]) => {
            slotValue(...args);
          }
        : (...args: unknown[]) => {
            childValue(...args);
            slotValue(...args);
          };
      continue;
    }

    if (childValue === undefined) {
      merged[key] = slotValue;
    }
  }

  return merged;
}

export const Slot = forwardRef<HTMLElement, SlotProps>(function Slot(
  { children, ...slotProps },
  forwardedRef,
) {
  if (!isValidElement(children) || children.type === Fragment) {
    throw new Error('Slot requires a single valid React element child.');
  }

  const child = children as ReactElement<Record<string, unknown>>;
  const childProps = child.props ?? {};
  const merged = mergeProps(slotProps, childProps);
  const composedRef = mergeRefs(forwardedRef as Ref<unknown> | undefined, getElementRef(child));

  if (composedRef !== undefined) {
    merged.ref = composedRef;
  }

  return cloneElement(child, merged);
});

Slot.displayName = 'Slot';
