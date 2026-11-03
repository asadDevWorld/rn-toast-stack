import type {
  PromiseMessages,
  ToastEntry,
  ToastId,
  ToastOptions,
  ToastState,
  ToastVariant,
} from './types';

export const DEFAULT_DURATION = 4000;

type Listener = () => void;

let state: ToastState = { entries: [], expanded: false };
const listeners = new Set<Listener>();
let counter = 0;

function emit() {
  listeners.forEach((listener) => listener());
}

function setState(next: Partial<ToastState>) {
  state = { ...state, ...next };
  emit();
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getState(): ToastState {
  return state;
}

function defaultDuration(variant: ToastVariant): number | false {
  return variant === 'loading' ? false : DEFAULT_DURATION;
}

function create(options: ToastOptions, id: ToastId): ToastEntry {
  const variant = options.variant ?? 'info';
  return {
    id,
    title: options.title,
    message: options.message,
    variant,
    duration: options.duration ?? defaultDuration(variant),
    action: options.action,
    icon: options.icon,
    onDismiss: options.onDismiss,
    status: 'active',
    timerKey: 0,
    createdAt: Date.now(),
  };
}

function merge(entry: ToastEntry, patch: Partial<ToastOptions>): ToastEntry {
  const variant = patch.variant ?? entry.variant;
  let duration = patch.duration ?? entry.duration;
  // A loading toast that turns into a result gets the normal timer.
  if (
    patch.duration === undefined &&
    entry.variant === 'loading' &&
    variant !== 'loading' &&
    entry.duration === false
  ) {
    duration = DEFAULT_DURATION;
  }
  const timerChanged = duration !== entry.duration || variant !== entry.variant;
  return {
    ...entry,
    title: patch.title ?? entry.title,
    message: patch.message !== undefined ? patch.message : entry.message,
    variant,
    duration,
    action: patch.action !== undefined ? patch.action : entry.action,
    icon: patch.icon !== undefined ? patch.icon : entry.icon,
    onDismiss: patch.onDismiss ?? entry.onDismiss,
    timerKey: timerChanged ? entry.timerKey + 1 : entry.timerKey,
  };
}

function show(options: ToastOptions): ToastId {
  const id = options.id ?? `toast-${++counter}`;
  const existing = state.entries.find((e) => e.id === id);
  if (existing) {
    update(id, options);
    return id;
  }
  setState({ entries: [...state.entries, create(options, id)] });
  return id;
}

function update(id: ToastId, patch: Partial<ToastOptions>) {
  setState({
    entries: state.entries.map((e) =>
      e.id === id && e.status === 'active' ? merge(e, patch) : e
    ),
  });
}

function dismiss(id: ToastId) {
  if (!state.entries.some((e) => e.id === id && e.status === 'active')) {
    return;
  }
  setState({
    entries: state.entries.map((e) =>
      e.id === id ? { ...e, status: 'closing' } : e
    ),
  });
}

function dismissAll() {
  setState({
    entries: state.entries.map((e) => ({ ...e, status: 'closing' })),
    expanded: false,
  });
}

/** Called by the host once the exit animation has finished. */
export function removeToast(id: ToastId) {
  const entry = state.entries.find((e) => e.id === id);
  if (!entry) {
    return;
  }
  setState({ entries: state.entries.filter((e) => e.id !== id) });
  entry.onDismiss?.();
}

export function setExpanded(expanded: boolean) {
  if (state.expanded !== expanded) {
    setState({ expanded });
  }
}

function variantShortcut(variant: ToastVariant) {
  return (
    title: string,
    options: Omit<ToastOptions, 'title' | 'variant'> = {}
  ) => show({ ...options, title, variant });
}

function promise<T>(
  promiseLike: Promise<T>,
  messages: PromiseMessages<T>,
  options: Omit<ToastOptions, 'title' | 'variant'> = {}
): Promise<T> {
  const id = show({ ...options, title: messages.loading, variant: 'loading' });
  return promiseLike.then(
    (value) => {
      update(id, {
        title:
          typeof messages.success === 'function'
            ? messages.success(value)
            : messages.success,
        variant: 'success',
      });
      return value;
    },
    (error: unknown) => {
      update(id, {
        title:
          typeof messages.error === 'function'
            ? messages.error(error)
            : messages.error,
        variant: 'error',
      });
      throw error;
    }
  );
}

/** Imperative API. Works anywhere, including outside React components. */
export const toast = {
  show,
  update,
  dismiss,
  dismissAll,
  promise,
  info: variantShortcut('info'),
  success: variantShortcut('success'),
  error: variantShortcut('error'),
  warning: variantShortcut('warning'),
  loading: variantShortcut('loading'),
};

/** Test helper: clears every toast and listener state. */
export function resetToastStore() {
  state = { entries: [], expanded: false };
  counter = 0;
  emit();
}
