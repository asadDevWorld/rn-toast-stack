import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { removeToast, toast } from './store';
import type { ToastEntry, ToastId, ToastPosition, ToastTheme } from './types';

export const STEP = 8;
export const GAP = 10;
const ENTER_DISTANCE = 120;
const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 800;
const EDGE_DISTANCE = 40;
const EDGE_VELOCITY = 600;

const SPRING = {
  damping: 26,
  stiffness: 300,
  mass: 1,
  reduceMotion: ReduceMotion.System,
};
const EXIT = { duration: 180, reduceMotion: ReduceMotion.System };

interface Props {
  entry: ToastEntry;
  index: number;
  position: ToastPosition;
  theme: ToastTheme;
  expanded: boolean;
  expandedSv: SharedValue<number>;
  heights: SharedValue<Record<string, number>>;
  order: SharedValue<string[]>;
  onHeight: (id: ToastId, height: number) => void;
  onToggle: () => void;
}

export function ToastItem({
  entry,
  index,
  position,
  theme,
  expanded,
  expandedSv,
  heights,
  order,
  onHeight,
  onToggle,
}: Props) {
  const sign = position === 'top' ? 1 : -1;
  const closing = entry.status === 'closing';
  const [pressed, setPressed] = useState(false);

  const progress = useSharedValue(0);
  const x = useSharedValue(0);
  const yDrag = useSharedValue(0);
  const pressScale = useSharedValue(1);
  const exiting = useRef(false);

  useEffect(() => {
    progress.value = withSpring(1, SPRING);
    AccessibilityInfo.announceForAccessibility(
      entry.message ? `${entry.title}. ${entry.message}` : entry.title
    );
    // Announce once, when the toast appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!closing || exiting.current) {
      return;
    }
    exiting.current = true;
    const finish = () => removeToast(entry.id);
    progress.value = withTiming(0, EXIT, () => {
      runOnJS(finish)();
    });
  }, [closing, entry.id, progress]);

  // Auto dismiss timer with pause and resume.
  const remaining = useRef<number>(
    typeof entry.duration === 'number' ? entry.duration : 0
  );
  const lastTimerKey = useRef(entry.timerKey);
  const paused = expanded || pressed || closing;
  useEffect(() => {
    if (lastTimerKey.current !== entry.timerKey) {
      lastTimerKey.current = entry.timerKey;
      remaining.current =
        typeof entry.duration === 'number' ? entry.duration : 0;
    }
    if (entry.duration === false || paused) {
      return;
    }
    const started = Date.now();
    const timer = setTimeout(() => toast.dismiss(entry.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (Date.now() - started)
      );
    };
  }, [entry.duration, entry.timerKey, entry.id, paused]);

  const dismissSelf = useCallback(() => toast.dismiss(entry.id), [entry.id]);

  const pan = usePanGesture({
    enabled: !closing,
    activeOffsetX: [-10, 10],
    activeOffsetY: [-10, 10],
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
      const away = -sign * e.translationY;
      yDrag.value = away > 0 ? e.translationY : e.translationY * 0.15;
    },
    onDeactivate: (e) => {
      'worklet';
      const away = -sign * e.translationY;
      const awayVelocity = -sign * e.velocityY;
      if (
        Math.abs(e.translationX) > SWIPE_DISTANCE ||
        Math.abs(e.velocityX) > SWIPE_VELOCITY
      ) {
        x.value = withTiming(Math.sign(e.translationX || e.velocityX) * 600, {
          duration: 220,
        });
        runOnJS(dismissSelf)();
        return;
      }
      if (away > EDGE_DISTANCE || awayVelocity > EDGE_VELOCITY) {
        yDrag.value = withTiming(-sign * 260, { duration: 220 });
        runOnJS(dismissSelf)();
        return;
      }
      x.value = withSpring(0, SPRING);
      yDrag.value = withSpring(0, SPRING);
    },
  });

  const style = useAnimatedStyle(() => {
    const e = expandedSv.value;
    let expandedOffset = 0;
    for (let j = 0; j < index; j++) {
      const id = order.value[j];
      expandedOffset += (id ? (heights.value[id] ?? 0) : 0) + GAP;
    }
    const offset = e * expandedOffset + (1 - e) * index * STEP;
    // Collapsed: cards behind the front one are clipped to its height, so a taller card
    // never peeks out below the stack.
    const frontId = order.value[0];
    const ownHeight = heights.value[entry.id];
    const frontHeight = frontId ? heights.value[frontId] : undefined;
    const height =
      index === 0 || ownHeight === undefined || frontHeight === undefined
        ? undefined
        : e * ownHeight + (1 - e) * Math.min(ownHeight, frontHeight);
    const scale = (1 - (1 - e) * index * 0.06) * pressScale.value;
    const dim = 1 - (1 - e) * index * 0.18;
    const enter = (1 - progress.value) * -sign * ENTER_DISTANCE;
    return {
      ...(height === undefined ? {} : { height }),
      opacity: progress.value * dim,
      zIndex: 100 - index,
      transform: [
        { translateY: sign * offset + enter + yDrag.value },
        { translateX: x.value },
        { scale },
      ],
    };
  });

  // Collapsed back cards show their bottom padding in the peek strip, not a sliver of text.
  const innerStyle = useAnimatedStyle(() => {
    const e = expandedSv.value;
    const frontId = order.value[0];
    const ownHeight = heights.value[entry.id];
    const frontHeight = frontId ? heights.value[frontId] : undefined;
    const overflow =
      index === 0 || ownHeight === undefined || frontHeight === undefined
        ? 0
        : Math.max(0, ownHeight - frontHeight);
    return { transform: [{ translateY: -(1 - e) * overflow }] };
  });

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onHeight(entry.id, Math.round(e.nativeEvent.layout.height));
    },
    [entry.id, onHeight]
  );

  const accent = theme[entry.variant === 'loading' ? 'info' : entry.variant];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          styles.card,
          position === 'top' ? styles.anchorTop : styles.anchorBottom,
          {
            backgroundColor: theme.background,
            borderColor: theme.border,
            borderRadius: theme.radius,
          },
          style,
        ]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <Animated.View style={[styles.inner, innerStyle]} onLayout={onLayout}>
          <Pressable
            style={styles.body}
            onPress={onToggle}
            onPressIn={() => {
              setPressed(true);
              pressScale.value = withSpring(0.98, SPRING);
            }}
            onPressOut={() => {
              setPressed(false);
              pressScale.value = withSpring(1, SPRING);
            }}
            accessibilityLabel={
              entry.message ? `${entry.title}. ${entry.message}` : entry.title
            }
            accessibilityHint="Double tap to expand or collapse notifications"
          >
            <View style={styles.iconSlot}>
              {entry.icon ?? (
                <VariantIcon variant={entry.variant} color={accent} />
              )}
            </View>
            <View style={styles.texts}>
              <Text
                style={[styles.title, { color: theme.text }]}
                numberOfLines={1}
              >
                {entry.title}
              </Text>
              {entry.message ? (
                <Text
                  style={[styles.message, { color: theme.muted }]}
                  numberOfLines={2}
                >
                  {entry.message}
                </Text>
              ) : null}
            </View>
          </Pressable>
          {entry.action ? (
            <Pressable
              style={({ pressed: p }) => [
                styles.action,
                p && styles.actionPressed,
              ]}
              onPress={() => {
                entry.action?.onPress();
                dismissSelf();
              }}
              accessibilityRole="button"
            >
              <Text style={[styles.actionLabel, { color: accent }]}>
                {entry.action.label}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

function VariantIcon({
  variant,
  color,
}: {
  variant: ToastEntry['variant'];
  color: string;
}) {
  if (variant === 'loading') {
    return <ActivityIndicator size="small" color={color} />;
  }
  const glyph = { info: 'i', success: '✓', error: '✕', warning: '!' }[variant];
  return (
    <View style={[styles.iconCircle, { backgroundColor: color }]}>
      <Text style={styles.iconGlyph}>{glyph}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  inner: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  anchorTop: { top: 0 },
  anchorBottom: { bottom: 0 },
  body: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 8,
    gap: 10,
  },
  iconSlot: { width: 24, alignItems: 'center', justifyContent: 'center' },
  iconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: { color: '#fff', fontSize: 13, fontWeight: '700', lineHeight: 16 },
  texts: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600' },
  message: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  action: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  actionPressed: { opacity: 0.6 },
  actionLabel: { fontSize: 14, fontWeight: '600' },
});
