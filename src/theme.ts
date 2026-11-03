import type { ToastTheme } from './types';

export const LIGHT_THEME: ToastTheme = {
  background: '#FFFFFF',
  text: '#111318',
  muted: '#6B7280',
  border: 'rgba(0,0,0,0.08)',
  info: '#3B82F6',
  success: '#16A34A',
  error: '#DC2626',
  warning: '#D97706',
  radius: 16,
};

export const DARK_THEME: ToastTheme = {
  ...LIGHT_THEME,
  background: '#1C1F26',
  text: '#F3F4F6',
  muted: '#9AA0AB',
  border: 'rgba(255,255,255,0.08)',
};
