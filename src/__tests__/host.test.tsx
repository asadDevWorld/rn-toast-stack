import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider, toast, useToasts } from '../index';
import { getState, resetToastStore } from '../store';

const METRICS = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 50, left: 0, right: 0, bottom: 34 },
};

function Badge() {
  const { toasts, expanded } = useToasts();
  return <Text testID="badge">{`${toasts.length}:${expanded}`}</Text>;
}

function renderApp(maxVisible = 3) {
  return render(
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={METRICS}>
        <ToastProvider maxVisible={maxVisible}>
          <Badge />
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  resetToastStore();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('ToastProvider', () => {
  it('renders a toast from the imperative api and auto dismisses it', () => {
    renderApp();
    act(() => {
      toast.success('Saved', { message: 'All good' });
    });
    expect(screen.getByText('Saved')).toBeTruthy();
    expect(screen.getByText('All good')).toBeTruthy();
    expect(screen.getByTestId('badge')).toHaveTextContent('1:false');
    act(() => {
      jest.advanceTimersByTime(4100);
    });
    expect(getState().entries[0]?.status).toBe('closing');
  });

  it('only draws maxVisible cards and queues the rest', () => {
    renderApp(2);
    act(() => {
      toast.info('one');
      toast.info('two');
      toast.info('three');
    });
    expect(screen.queryByText('one')).toBeNull();
    expect(screen.getByText('two')).toBeTruthy();
    expect(screen.getByText('three')).toBeTruthy();
  });

  it('tapping a card toggles the expanded state when there is more than one', () => {
    renderApp();
    act(() => {
      toast.info('solo');
    });
    fireEvent.press(screen.getByText('solo'));
    expect(screen.getByTestId('badge')).toHaveTextContent('1:false');
    act(() => {
      toast.info('second');
    });
    fireEvent.press(screen.getByText('second'));
    expect(screen.getByTestId('badge')).toHaveTextContent('2:true');
    fireEvent.press(screen.getByText('second'));
    expect(screen.getByTestId('badge')).toHaveTextContent('2:false');
  });

  it('the action button runs its handler and dismisses the toast', () => {
    renderApp();
    const onPress = jest.fn();
    act(() => {
      toast.info('Archived', { action: { label: 'Undo', onPress } });
    });
    fireEvent.press(screen.getByText('Undo'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(getState().entries[0]?.status).toBe('closing');
  });
});
