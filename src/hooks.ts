import { useMemo, useSyncExternalStore } from 'react';
import { getState, setExpanded, subscribe, toast } from './store';
import type { ToastEntry } from './types';

export interface ToastsApi {
  /** Every toast, oldest first, including ones animating out. */
  toasts: ToastEntry[];
  /** Whether the stack is fanned out. */
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  show: typeof toast.show;
  update: typeof toast.update;
  dismiss: typeof toast.dismiss;
  dismissAll: typeof toast.dismissAll;
  promise: typeof toast.promise;
}

/** Reactive view of the toast store, for badges, custom hosts, or tests. */
export function useToasts(): ToastsApi {
  const state = useSyncExternalStore(subscribe, getState, getState);
  return useMemo(
    () => ({
      toasts: state.entries,
      expanded: state.expanded,
      setExpanded,
      show: toast.show,
      update: toast.update,
      dismiss: toast.dismiss,
      dismissAll: toast.dismissAll,
      promise: toast.promise,
    }),
    [state]
  );
}
