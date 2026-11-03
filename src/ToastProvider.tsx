import { useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { DARK_THEME, LIGHT_THEME } from './theme';
import { ToastHost } from './ToastHost';
import type { ToastPosition, ToastTheme } from './types';

export interface ToastProviderProps {
  children: ReactNode;
  /** Screen edge the stack hangs from. Default 'top'. */
  position?: ToastPosition;
  /** Cards drawn at once; further toasts wait in a queue. Default 3. */
  maxVisible?: number;
  /** Extra distance from the safe area, in px. Default 0. */
  offset?: number;
  /** Colours and radius. Defaults follow the system colour scheme. */
  theme?: Partial<ToastTheme>;
}

/**
 * Put this once near the root of the app, inside `GestureHandlerRootView` and `SafeAreaProvider`.
 */
export function ToastProvider({
  children,
  position = 'top',
  maxVisible = 3,
  offset = 0,
  theme,
}: ToastProviderProps) {
  const scheme = useColorScheme();
  const merged = useMemo<ToastTheme>(
    () => ({ ...(scheme === 'dark' ? DARK_THEME : LIGHT_THEME), ...theme }),
    [scheme, theme]
  );
  return (
    <>
      {children}
      <ToastHost
        position={position}
        maxVisible={Math.max(1, maxVisible)}
        offset={offset}
        theme={merged}
      />
    </>
  );
}
