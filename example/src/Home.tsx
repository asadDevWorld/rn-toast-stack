import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  toast,
  useToasts,
  type ToastPosition,
} from '@asaddevworld/toast-stack';

const colors = {
  bg: '#0F1115',
  card: '#181B22',
  border: '#262A33',
  text: '#F3F4F6',
  muted: '#9AA0AB',
  accent: '#6C8CFF',
};

function Row({
  title,
  body,
  onPress,
}: {
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowBody}>{body}</Text>
    </Pressable>
  );
}

function Segment<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmentRow}>
      <Text style={styles.segmentLabel}>{label}</Text>
      <View style={styles.segment}>
        {options.map((o) => (
          <Pressable
            key={String(o)}
            onPress={() => onChange(o)}
            style={[styles.segmentItem, o === value && styles.segmentActive]}
          >
            <Text
              style={[
                styles.segmentText,
                o === value && styles.segmentTextActive,
              ]}
            >
              {String(o)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function fakeRequest(shouldFail: boolean) {
  return new Promise<{ count: number }>((resolve, reject) => {
    setTimeout(() => {
      if (shouldFail) {
        reject(new Error('Network timeout'));
      } else {
        resolve({ count: 3 });
      }
    }, 1800);
  });
}

export function Home({
  position,
  onPosition,
  maxVisible,
  onMaxVisible,
}: {
  position: ToastPosition;
  onPosition: (p: ToastPosition) => void;
  maxVisible: number;
  onMaxVisible: (n: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { toasts } = useToasts();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={styles.heading}>rn-toast-stack</Text>
      <Text style={styles.sub}>
        Tap the stack to fan it out. Swipe a card to dismiss. Open:{' '}
        {toasts.length}
      </Text>

      <Row
        title="Success"
        body="Short confirmation, auto dismisses in 4 s."
        onPress={() => toast.success('Changes saved')}
      />
      <Row
        title="Error with message"
        body="Two lines of detail under the title."
        onPress={() =>
          toast.error('Upload failed', {
            message:
              'The file is larger than 25 MB. Compress it and try again.',
          })
        }
      />
      <Row
        title="Action"
        body="A button on the right. Pressing it dismisses the toast."
        onPress={() =>
          toast.info('Message archived', {
            action: { label: 'Undo', onPress: () => toast.success('Restored') },
            duration: 6000,
          })
        }
      />
      <Row
        title="Warning, sticky"
        body="duration: false keeps it until you swipe it away."
        onPress={() =>
          toast.warning('Low storage', {
            message: 'Less than 1 GB left on this device.',
            duration: false,
          })
        }
      />
      <Row
        title="Promise"
        body="Loading spinner, then success in place."
        onPress={() =>
          toast
            .promise(fakeRequest(false), {
              loading: 'Syncing photos',
              success: (r) => `Synced ${r.count} photos`,
              error: (e) => (e instanceof Error ? e.message : 'Failed'),
            })
            .catch(() => undefined)
        }
      />
      <Row
        title="Promise that fails"
        body="Loading spinner, then the error message."
        onPress={() =>
          toast
            .promise(fakeRequest(true), {
              loading: 'Syncing photos',
              success: 'Synced',
              error: (e) => (e instanceof Error ? e.message : 'Failed'),
            })
            .catch(() => undefined)
        }
      />
      <Row
        title="Burst of five"
        body={`Only ${maxVisible} are drawn; the rest queue up.`}
        onPress={() => {
          [
            'Backup started',
            'Contacts synced',
            'New follower',
            'Build passed',
            'Battery full',
          ].forEach((t, i) =>
            setTimeout(
              () =>
                toast.show({ title: t, variant: i % 2 ? 'success' : 'info' }),
              i * 250
            )
          );
        }}
      />
      <Row
        title="Stack of three"
        body="Three sticky cards of different heights, to see the stack."
        onPress={() => {
          toast.info('Backup complete', { duration: false });
          setTimeout(
            () =>
              toast.success('Contacts synced', {
                message: '214 contacts were merged with your address book.',
                duration: false,
              }),
            300
          );
          setTimeout(
            () =>
              toast.warning('Low storage', {
                message: 'Less than 1 GB left on this device.',
                duration: false,
                action: { label: 'Manage', onPress: () => undefined },
              }),
            600
          );
        }}
      />
      <Row
        title="Dismiss all"
        body="Clears every card at once."
        onPress={() => toast.dismissAll()}
      />

      <View style={styles.controls}>
        <Segment
          label="Position"
          value={position}
          options={['top', 'bottom'] as ToastPosition[]}
          onChange={onPosition}
        />
        <Segment
          label="Max visible"
          value={maxVisible}
          options={[1, 2, 3, 5]}
          onChange={onMaxVisible}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, gap: 10 },
  heading: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  sub: { fontSize: 15, color: colors.muted, marginBottom: 8, lineHeight: 21 },
  row: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  pressed: { opacity: 0.85 },
  rowTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  rowBody: { fontSize: 14, color: colors.muted, marginTop: 3, lineHeight: 20 },
  controls: {
    marginTop: 8,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 12,
  },
  segmentRow: { gap: 8 },
  segmentLabel: { color: colors.muted, fontSize: 13 },
  segment: { flexDirection: 'row', gap: 8 },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.accent },
  segmentText: { color: colors.muted, fontWeight: '600' },
  segmentTextActive: { color: '#fff' },
});
