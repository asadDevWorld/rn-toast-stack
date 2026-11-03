import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  DEFAULT_DURATION,
  getState,
  removeToast,
  resetToastStore,
  setExpanded,
  toast,
} from '../store';

beforeEach(() => resetToastStore());

describe('toast store', () => {
  it('shows toasts in order with generated ids and defaults', () => {
    const a = toast.success('Saved');
    const b = toast.loading('Working');
    const entries = getState().entries;
    expect(entries.map((e) => e.id)).toEqual([a, b]);
    expect(entries[0]).toMatchObject({
      variant: 'success',
      duration: DEFAULT_DURATION,
      status: 'active',
    });
    expect(entries[1]).toMatchObject({ variant: 'loading', duration: false });
  });

  it('reuses an id to update in place and bumps the timer key on changes', () => {
    toast.show({ id: 'x', title: 'One' });
    toast.show({ id: 'x', title: 'Two', duration: 1000 });
    const entries = getState().entries;
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      title: 'Two',
      duration: 1000,
      timerKey: 1,
    });
  });

  it('gives a loading toast the default duration once it becomes a result', () => {
    const id = toast.loading('Uploading');
    toast.update(id, { variant: 'success', title: 'Uploaded' });
    expect(getState().entries[0]).toMatchObject({
      variant: 'success',
      duration: DEFAULT_DURATION,
    });
  });

  it('dismiss marks closing, remove drops it and calls onDismiss', () => {
    let dismissed = 0;
    const id = toast.info('Hi', { onDismiss: () => dismissed++ });
    toast.dismiss(id);
    expect(getState().entries[0]?.status).toBe('closing');
    toast.update(id, { title: 'ignored while closing' });
    expect(getState().entries[0]?.title).toBe('Hi');
    removeToast(id);
    expect(getState().entries).toHaveLength(0);
    expect(dismissed).toBe(1);
  });

  it('dismissAll closes everything and collapses the stack', () => {
    toast.info('a');
    toast.info('b');
    setExpanded(true);
    toast.dismissAll();
    expect(getState().entries.every((e) => e.status === 'closing')).toBe(true);
    expect(getState().expanded).toBe(false);
  });

  it('promise resolves to success with the computed title', async () => {
    const result = await toast.promise(Promise.resolve(3), {
      loading: 'Loading',
      success: (n) => `Got ${n}`,
      error: 'Nope',
    });
    expect(result).toBe(3);
    expect(getState().entries[0]).toMatchObject({
      title: 'Got 3',
      variant: 'success',
      duration: DEFAULT_DURATION,
    });
  });

  it('promise rejects to error and rethrows', async () => {
    await expect(
      toast.promise(Promise.reject(new Error('boom')), {
        loading: 'Loading',
        success: 'Done',
        error: (e) => (e instanceof Error ? e.message : 'Failed'),
      })
    ).rejects.toThrow('boom');
    expect(getState().entries[0]).toMatchObject({
      title: 'boom',
      variant: 'error',
    });
  });
});
