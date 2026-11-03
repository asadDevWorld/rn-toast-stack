import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  ReduceMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getState, setExpanded, subscribe } from './store';
import { ToastItem } from './ToastItem';
import type { ToastId, ToastPosition, ToastTheme } from './types';

interface Props {
  position: ToastPosition;
  maxVisible: number;
  offset: number;
  theme: ToastTheme;
}

const EDGE_MARGIN = 12;

export function ToastHost({ position, maxVisible, offset, theme }: Props) {
  const state = useSyncExternalStore(subscribe, getState, getState);
  const insets = useSafeAreaInsets();
  const heights = useSharedValue<Record<string, number>>({});
  const order = useSharedValue<string[]>([]);
  const expandedSv = useSharedValue(0);

  const active = useMemo(
    () => state.entries.filter((e) => e.status === 'active').reverse(),
    [state.entries]
  );
  const visible = useMemo(
    () => active.slice(0, maxVisible),
    [active, maxVisible]
  );
  const closing = useMemo(
    () => state.entries.filter((e) => e.status === 'closing'),
    [state.entries]
  );

  useEffect(() => {
    order.value = visible.map((e) => e.id);
  }, [visible, order]);

  useEffect(() => {
    if (active.length <= 1 && state.expanded) {
      setExpanded(false);
    }
  }, [active.length, state.expanded]);

  useEffect(() => {
    expandedSv.value = withSpring(state.expanded ? 1 : 0, {
      damping: 26,
      stiffness: 280,
      reduceMotion: ReduceMotion.System,
    });
  }, [state.expanded, expandedSv]);

  const onHeight = useCallback(
    (id: ToastId, height: number) => {
      if (heights.value[id] !== height) {
        heights.value = { ...heights.value, [id]: height };
      }
    },
    [heights]
  );

  const onToggle = useCallback(() => {
    if (active.length > 1) {
      setExpanded(!getState().expanded);
    }
  }, [active.length]);

  const anchor =
    position === 'top'
      ? { top: insets.top + offset + 8 }
      : { bottom: insets.bottom + offset + 8 };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {state.expanded ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setExpanded(false)}
          accessibilityLabel="Collapse notifications"
        />
      ) : null}
      <View style={[styles.anchor, anchor]} pointerEvents="box-none">
        {[...closing, ...visible].map((entry) => {
          const index = Math.max(0, visible.indexOf(entry));
          return (
            <ToastItem
              key={entry.id}
              entry={entry}
              index={index}
              position={position}
              theme={theme}
              expanded={state.expanded}
              expandedSv={expandedSv}
              heights={heights}
              order={order}
              onHeight={onHeight}
              onToggle={onToggle}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: EDGE_MARGIN,
    right: EDGE_MARGIN,
  },
});
