import type { ReactNode } from 'react';

export type ToastId = string;

export type ToastVariant = 'info' | 'success' | 'error' | 'warning' | 'loading';

export type ToastPosition = 'top' | 'bottom';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  /** One line, bold. */
  title: string;
  /** One or two lines under the title. */
  message?: string;
  /** Icon and accent colour. Default 'info'. */
  variant?: ToastVariant;
  /** Milliseconds before auto dismiss, or false to keep it. Default 4000, or false for 'loading'. */
  duration?: number | false;
  /** A button on the right. Pressing it dismisses the toast. */
  action?: ToastAction;
  /** Replaces the variant icon. */
  icon?: ReactNode;
  /** Called after the exit animation. */
  onDismiss?: () => void;
  /** Reuse an id to update a toast in place. */
  id?: ToastId;
}

export type ToastStatus = 'active' | 'closing';

export interface ToastEntry {
  id: ToastId;
  title: string;
  message?: string;
  variant: ToastVariant;
  duration: number | false;
  action?: ToastAction;
  icon?: ReactNode;
  onDismiss?: () => void;
  status: ToastStatus;
  /** Increments whenever the timer should restart. */
  timerKey: number;
  createdAt: number;
}

export interface ToastTheme {
  background: string;
  text: string;
  muted: string;
  border: string;
  info: string;
  success: string;
  error: string;
  warning: string;
  radius: number;
}

export interface PromiseMessages<T> {
  loading: string;
  success: string | ((value: T) => string);
  error: string | ((error: unknown) => string);
}

export interface ToastState {
  entries: ToastEntry[];
  expanded: boolean;
}
