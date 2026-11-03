# rn-toast-stack: behaviour spec

Written from the behaviour of two earlier demos (a Clerk-style stacked toast and a simple toast with
gestures) and from what a production toast system needs. The implementation is built from this document.

## Goal

Call `toast.success('Saved')` from anywhere, including outside React. Toasts appear at the top (or bottom)
of the screen as a card stack: the newest sits in front, older ones peek out behind it, smaller and dimmer.
Tap the stack to fan it out into a list; tap again to collapse. Swipe a toast sideways or away from the
screen edge to dismiss it. Toasts auto-dismiss on a timer that pauses while the stack is expanded or a
toast is pressed. A promise toast shows a spinner and turns into success or error when the promise settles.

## Public API

```ts
<ToastProvider position="top" maxVisible={3} offset={0} theme={{ ... }}>
  <App />
</ToastProvider>

toast.show({ title, message, variant, duration, action, icon, id })  // returns id
toast.success(title, options?)   toast.error(...)   toast.info(...)   toast.warning(...)
toast.loading(title, options?)   // no auto dismiss until updated
toast.update(id, patch)          // change any option; resets the timer when duration changes
toast.dismiss(id)                toast.dismissAll()
toast.promise(promise, { loading, success, error })  // strings or functions of the value / error

const { toasts, expanded, setExpanded } = useToasts()  // reactive, for custom hosts or badges
```

Options per toast:

| option | type | default | meaning |
|---|---|---|---|
| title | string | required | one line, bold |
| message | string | | one or two lines under the title |
| variant | 'info' \| 'success' \| 'error' \| 'warning' \| 'loading' | 'info' | icon and accent colour |
| duration | number \| false | 4000 (loading: false) | ms before auto dismiss; false keeps it until dismissed |
| action | { label, onPress } | | a button on the right; pressing it dismisses the toast |
| icon | ReactNode | | replaces the variant icon |
| onDismiss | () => void | | called after the exit animation |

Provider props: `position` ('top' default, or 'bottom'), `maxVisible` (3), `offset` (extra px from the
safe area), `theme` (colours and radius; defaults follow the system colour scheme).

## Behaviour

Enter: a new toast slides in from the nearest screen edge with a spring and becomes the front card.
Existing cards move back one step: offset 8 px per step, scale down 6 % per step, dimmer per step.
Only `maxVisible` cards are rendered; further toasts wait in a queue and appear as cards leave.

Expand: tapping any card fans the stack out: cards line up with a 10 px gap, full size, in order newest
first. Tapping again collapses. The stack collapses by itself when one card is left. Timers pause while
expanded.

Dismiss: horizontal swipe beyond 80 px or a fast fling removes the card in that direction. A swipe towards
the nearest screen edge (up for top, down for bottom) beyond 40 px also removes it. Any other release
springs back. A card leaving animates out (fade + slide) before it is removed, and `onDismiss` fires after.

Timer: starts when the card is shown; pauses while expanded or while the card is pressed; resumes with the
remaining time. `duration: false` never auto-dismisses.

Promise: `toast.promise` shows a loading card, then updates it in place to success or error with the
default duration. The returned promise resolves or rejects with the original result.

Accessibility: each card has role alert; the title and message are announced when shown. The action is a
button. Reduced motion turns springs into short timings.

## Example app screens

One screen: buttons for each variant, a promise demo, a long message, an action toast, a burst of five
to show the queue, and toggles for position and maxVisible.
