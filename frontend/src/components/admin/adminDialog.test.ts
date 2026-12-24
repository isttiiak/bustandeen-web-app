// @vitest-environment jsdom
import { act, createElement as h, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AdminDialog from './AdminDialog.js';
import { PanelHidden } from './panelHidden.js';

// E5: one dialog with one keyboard behaviour for the whole panel.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let opener: HTMLButtonElement;
beforeEach(() => {
  document.body.innerHTML = '<button id="opener">Open</button><div id="root"></div>';
  opener = document.querySelector('#opener')!;
  opener.focus();
  root = createRoot(document.querySelector('#root')!);
});
afterEach(() => act(() => root.unmount()));

const show = (...nodes: ReactNode[]) => act(() => root.render(h('div', null, ...nodes)));
const dialog = (name: string, onClose = vi.fn()) =>
  h(
    AdminDialog,
    { key: name, title: name, onClose, children: null },
    h('button', { id: `${name}-first` }, 'Cancel'),
    h('button', { disabled: true }, 'Off'),
    h('button', { id: `${name}-last` }, 'Yes')
  );
const press = (key: string, shiftKey = false) => {
  const e = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  act(() => void document.activeElement!.dispatchEvent(e));
};
const focused = () => document.activeElement!.id;

it('moves focus in, keeps Tab inside, and gives the focus back', () => {
  show(dialog('a'));
  expect(focused()).toBe('a-first');
  press('Tab', true);
  expect(focused()).toBe('a-last');
  press('Tab');
  expect(focused()).toBe('a-first');
  // Lost focus (a button that was switched off) comes back at the next Tab.
  (document.activeElement as HTMLElement).blur();
  press('Tab');
  expect(focused()).toBe('a-first');
  show();
  expect(document.activeElement).toBe(opener);
});

it('Escape closes only the dialog in front', () => {
  const [under, over] = [vi.fn(), vi.fn()];
  show(dialog('a', under));
  show(dialog('a', under), dialog('b', over));
  press('Escape');
  expect(over).toHaveBeenCalledOnce();
  expect(under).not.toHaveBeenCalled();
  show(dialog('a', under));
  expect(focused()).toBe('a-first');
  press('Escape');
  expect(under).toHaveBeenCalledOnce();
});

it('is out of sight and deaf while the page is held under a sign-in', () => {
  const close = vi.fn();
  const held = (hidden: boolean) =>
    h(PanelHidden.Provider, { key: 'p', value: hidden }, dialog('a', close));
  show(held(false));
  show(held(true));
  expect(document.querySelector('[role="dialog"]')!.closest('.hidden')).not.toBeNull();
  press('Escape');
  expect(close).not.toHaveBeenCalled();
  show(held(false));
  expect(focused()).toBe('a-first');
});
