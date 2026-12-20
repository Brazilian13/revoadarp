import { useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { createToaster } from '@chakra-ui/react';
import type { Placement } from '@zag-js/toast';

export const toaster = createToaster({
  placement: 'top-end',
  gap: 16,
});

type InternalOptions = Parameters<typeof toaster.create>[0];
type InternalPromiseOptions = Parameters<typeof toaster.promise>[1];
type InternalSharedOptions = Parameters<typeof toaster.promise>[2];

type ToastAlertStatus = 'info' | 'warning' | 'success' | 'error';

export const TYPE_TO_ALERT_STATUS: Record<string, ToastAlertStatus> = {
  info: 'info',
  warning: 'warning',
  success: 'success',
  error: 'error',
  loading: 'info',
};

const POSITION_MAP: Record<ToastPosition, Placement> = {
  top: 'top',
  'top-right': 'top-end',
  'top-left': 'top-start',
  'top-start': 'top-start',
  'top-end': 'top-end',
  bottom: 'bottom',
  'bottom-right': 'bottom-end',
  'bottom-left': 'bottom-start',
  'bottom-start': 'bottom-start',
  'bottom-end': 'bottom-end',
};

export type ToastStatus = 'info' | 'success' | 'warning' | 'error' | 'loading';
export type ToastPosition =
  | 'top'
  | 'top-right'
  | 'top-left'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-start'
  | 'bottom-end';

export type UseToastOptions = {
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  status?: ToastStatus;
  duration?: number;
  position?: ToastPosition;
  isClosable?: boolean;
};

export type ToastPromiseOptions<T> = {
  loading: UseToastOptions;
  success?: UseToastOptions | ((value: T) => UseToastOptions);
  error?: UseToastOptions | ((reason: unknown) => UseToastOptions);
  finally?: () => void | Promise<void>;
};

type ToastFn = ((options?: UseToastOptions) => string) & {
  close: (id?: string) => void;
  closeAll: () => void;
  update: (id: string, options: UseToastOptions) => string;
  isActive: (id: string) => boolean;
  promise: <T>(
    promise: Promise<T> | (() => Promise<T>),
    options: ToastPromiseOptions<T>,
    shared?: UseToastOptions,
  ) => ReturnType<typeof toaster.promise>;
};

function mapPosition(position: ToastPosition | undefined): Placement | undefined {
  if (!position) return undefined;
  return POSITION_MAP[position] ?? position;
}

function normalizeOptions(options?: UseToastOptions, opts?: { omitType?: boolean }): InternalOptions {
  const result: Record<string, unknown> = {};

  if (!options) {
    return result as InternalOptions;
  }

  const { status, position, isClosable, ...rest } = options;

  if (status && !opts?.omitType) {
    result.type = status;
  }

  if (position) {
    const placement = mapPosition(position);
    if (placement) {
      result.placement = placement;
    }
  }

  if (typeof isClosable === 'boolean') {
    result.closable = isClosable;
  }

  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }

  return result as InternalOptions;
}

function mergeOptions(
  getDefaults: () => UseToastOptions | undefined,
  options?: UseToastOptions,
  opts?: { omitType?: boolean },
): InternalOptions {
  return {
    ...normalizeOptions(getDefaults(), opts),
    ...normalizeOptions(options, opts),
  } as InternalOptions;
}

function resolveToastOptions<T>(
  option: UseToastOptions | ((value: T) => UseToastOptions) | undefined,
  fallbackStatus: ToastStatus,
): ((value: unknown) => InternalOptions) | undefined {
  if (!option) return undefined;

  return (value: unknown) => {
    const resolved = typeof option === 'function' ? option(value as T) : option;
    return normalizeOptions({ status: fallbackStatus, ...(resolved ?? {}) }, { omitType: true });
  };
}

function createToast(getDefaults: () => UseToastOptions | undefined): ToastFn {
  const toast = ((options?: UseToastOptions) => {
    return toaster.create(mergeOptions(getDefaults, options));
  }) as ToastFn;

  toast.close = (id?: string) => {
    if (id) {
      toaster.dismiss(id);
    } else {
      toaster.dismiss();
    }
  };

  toast.closeAll = () => {
    toaster.dismiss();
  };

  toast.update = (id: string, options: UseToastOptions) => {
    return toaster.update(id, mergeOptions(getDefaults, options));
  };

  toast.isActive = (id: string) => toaster.isVisible(id);

  toast.promise = <T,>(
    promise: Promise<T> | (() => Promise<T>),
    options: ToastPromiseOptions<T>,
    shared?: UseToastOptions,
  ) => {
    const sharedOptions = mergeOptions(getDefaults, shared, { omitType: true }) as InternalSharedOptions;

    const normalized: InternalPromiseOptions = {
      loading: normalizeOptions({ status: 'loading', ...options.loading }),
      success: resolveToastOptions(options.success, 'success'),
      error: resolveToastOptions(options.error, 'error'),
      finally: options.finally,
    };

    return toaster.promise(promise, normalized, sharedOptions);
  };

  return toast;
}

export function useToast(defaultOptions?: UseToastOptions): ToastFn {
  const defaultsRef = useRef(defaultOptions);
  defaultsRef.current = defaultOptions;

  return useMemo(() => createToast(() => defaultsRef.current), []);
}
