# rn-toast-stack

[![npm](https://img.shields.io/npm/v/@asaddevworld/toast-stack)](https://www.npmjs.com/package/@asaddevworld/toast-stack)

Stacked toast notifications for React Native. Call `toast.success('Saved')` from anywhere, including outside React. Toasts stack like cards at the top or bottom of the screen, fan out on tap, swipe away, pause their timers while you look at them, and a promise toast turns from a spinner into the result in place. Everything animates on the UI thread with Reanimated and Gesture Handler.



<a href="https://github.com/asadDevWorld/rn-toast-stack/blob/main/docs/demo.mp4"><img src="https://raw.githubusercontent.com/asadDevWorld/rn-toast-stack/main/docs/demo.gif" width="300" alt="rn-toast-stack demo" /></a>



_Demo recorded on the iOS Simulator from the example app, shown at 2x speed. Full video: [docs/demo.mp4](docs/demo.mp4)._

## Install

```bash
npm install @asaddevworld/toast-stack react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
```

With Expo:

```bash
npx expo install @asaddevworld/toast-stack react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context
```

Requires React Native 0.76 or newer, Reanimated 4, and Gesture Handler 3. Follow their installation guides once (Babel plugin for Worklets, `GestureHandlerRootView` at the root).

## Setup

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '@asaddevworld/toast-stack';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ToastProvider>
          <Root />
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

## Usage

```ts
import { toast } from '@asaddevworld/toast-stack';

toast.success('Changes saved');

toast.error('Upload failed', {
  message: 'The file is larger than 25 MB.',
});

toast.info('Message archived', {
  action: { label: 'Undo', onPress: restore },
  duration: 6000,
});

const id = toast.loading('Syncing');
toast.update(id, { variant: 'success', title: 'Synced' });

await toast.promise(save(), {
  loading: 'Saving',
  success: (result) => `Saved ${result.count} items`,
  error: (e) => (e instanceof Error ? e.message : 'Failed'),
});
```

No hook is needed to show a toast. `useToasts()` gives a reactive view when you want one, for a badge or a custom host.

## API

### `toast`

| member | description |
|---|---|
| `show(options)` | Show a toast, returns its id. Reusing `options.id` updates in place. |
| `success`, `error`, `info`, `warning`, `loading` | `(title, options?)` shortcuts for `show` with the variant set. |
| `update(id, patch)` | Change any option of a visible toast. Changing duration or variant restarts the timer. |
| `dismiss(id)` | Animate a toast out. |
| `dismissAll()` | Animate every toast out and collapse the stack. |
| `promise(promise, { loading, success, error }, options?)` | Loading toast that becomes success or error. Resolves or rejects with the original result. |

### Options

| option | type | default | description |
|---|---|---|---|
| `title` | `string` | required | One line, bold. |
| `message` | `string` | | Up to two lines under the title. |
| `variant` | `'info' \| 'success' \| 'error' \| 'warning' \| 'loading'` | `'info'` | Icon and accent colour. |
| `duration` | `number \| false` | `4000`, `false` for loading | Milliseconds before auto dismiss. `false` keeps it until dismissed. |
| `action` | `{ label, onPress }` | | Button on the right. Pressing it dismisses the toast. |
| `icon` | `ReactNode` | | Replaces the variant icon. |
| `onDismiss` | `() => void` | | Called after the exit animation. |
| `id` | `string` | generated | Set it to update the same toast later. |

### `ToastProvider` props

| prop | type | default | description |
|---|---|---|---|
| `position` | `'top' \| 'bottom'` | `'top'` | Screen edge the stack hangs from. |
| `maxVisible` | `number` | `3` | Cards drawn at once. Further toasts queue and appear as cards leave. |
| `offset` | `number` | `0` | Extra distance from the safe area. |
| `theme` | `Partial<ToastTheme>` | system scheme | Colours and radius. `LIGHT_THEME` and `DARK_THEME` are exported. |

### `useToasts()`

Returns `{ toasts, expanded, setExpanded, show, update, dismiss, dismissAll, promise }`. `toasts` includes cards that are animating out, with `status: 'closing'`.

## Behaviour notes

- The newest toast is the front card. Cards behind it step back 8 px, shrink 6 % and dim per step.
- Tap any card to fan the stack out into a list; tap again or tap outside to collapse. The stack collapses by itself when one card is left.
- Swipe sideways past 80 px, or fling, to dismiss. A swipe towards the screen edge past 40 px also dismisses. Anything less springs back.
- Timers pause while the stack is expanded or a card is pressed, and resume with the remaining time.
- Each card has the alert role and is announced when shown. The action is a button. Reduced motion shortens the animations.

## Example app

```bash
yarn
yarn example ios
```

One screen with every variant, an action toast, a sticky warning, promise success and failure, a burst of five to show the queue, and toggles for position and `maxVisible`.

## Credits

Inspired by the stacked toast demos by Enzo Mangano at reactiive.io and by Clerk's notification stack. Implemented from scratch for this package.

## License

MIT © Asad Ali
