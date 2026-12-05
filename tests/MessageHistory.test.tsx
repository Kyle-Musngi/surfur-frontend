import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { MessageHistory } from '../src/components/Messaging/MessageHistory';
import type { MessagingMessage } from '../src/api/messaging';
let host: HTMLDivElement, root: Root, height: number;
const msg = (id: string, local_status?: 'sending') => ({ id, conversation: 'a', local_status } as MessagingMessage);
const render = async (messages: MessagingMessage[], conversationId = 'a') => {
  await act(async () => root.render(<MessageHistory className="history" conversationId={conversationId} messages={messages}><div>Messages</div></MessageHistory>));
  return host.querySelector('.history') as HTMLDivElement;
};
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  height = 1000;
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => height);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const scroll = async (el: HTMLElement, top: number) => { await act(async () => { el.scrollTop = top; el.dispatchEvent(new Event('scroll', { bubbles: true })); }); };
it('opens latest, preserves older reading on incoming/poll and lets the user jump to new messages', async () => {
  const el = await render([msg('1')]); expect(el.scrollTop).toBe(1000);
  await scroll(el, 100);
  height = 1100; await render([msg('1'), msg('2')]);
  expect(el.scrollTop).toBe(100); expect(host.textContent).toContain('New Messages');
  await render([msg('1'), msg('2')]); expect(el.scrollTop).toBe(100);
  await act(async () => host.querySelector('button')!.click()); expect(el.scrollTop).toBe(1100);
});
it('follows incoming near bottom and outgoing from older history', async () => {
  const el = await render([msg('1')]); await scroll(el, 680);
  height = 1200; await render([msg('1'), msg('2')]); expect(el.scrollTop).toBe(1200);
  await scroll(el, 50); height = 1300; await render([msg('1'), msg('2'), msg('3', 'sending')]); expect(el.scrollTop).toBe(1300);
});
it('anchors prepended history and resets when switching conversation', async () => {
  const el = await render([msg('2'), msg('3')]); await scroll(el, 120);
  height = 1400; await render([msg('1'), msg('2'), msg('3')]); expect(el.scrollTop).toBe(520);
  await render([{ ...msg('4'), conversation: 'b' }], 'b'); expect(el.scrollTop).toBe(1400);
});
