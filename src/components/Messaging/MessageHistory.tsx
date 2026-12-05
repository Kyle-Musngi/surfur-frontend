import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { MessagingMessage } from '../../api/messaging';
import './MessageHistory.css';

/** Scroll only the history, never its ancestors or the browser window. */
export function MessageHistory({ conversationId, messages, className, children }: {
  conversationId: string | null; messages: MessagingMessage[]; className: string; children: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const previous = useRef({ conversationId, first: '', last: '', height: 0, top: 0 });
  const [hasNew, setHasNew] = useState(false);
  const visible = messages.filter(m => m.conversation === conversationId);
  const first = visible[0]?.id || '';
  const last = visible.at(-1);
  const lastKey = last?.client_id || last?.id || '';
  const outgoing = last?.local_status === 'sending';
  const toLatest = () => {
    const el = viewport.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    nearBottom.current = true;
    setHasNew(false);
  };
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const old = previous.current;
    if (old.conversationId !== conversationId || !old.last) toLatest();
    else if (lastKey !== old.last) {
      if (nearBottom.current || outgoing) toLatest();
      else setHasNew(true);
    } else if (first !== old.first && first) {
      el.scrollTop = old.top + el.scrollHeight - old.height;
    }
    previous.current = { conversationId, first, last: lastKey, height: el.scrollHeight, top: el.scrollTop };
  }, [conversationId, first, lastKey, outgoing]);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el || !content.current) return;
    const observer = new ResizeObserver(() => {
      if (nearBottom.current) el.scrollTop = el.scrollHeight;
      previous.current.height = el.scrollHeight;
      previous.current.top = el.scrollTop;
    });
    observer.observe(el);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, []);
  return <div className="message-history">
    <div ref={viewport} className={`${className} message-history__viewport`} onScroll={() => {
      const el = viewport.current!;
      nearBottom.current = el.scrollHeight - el.clientHeight - el.scrollTop <= 64;
      previous.current.top = el.scrollTop;
      previous.current.height = el.scrollHeight;
      if (nearBottom.current) setHasNew(false);
    }}>
      <div ref={content} className="message-history__content">{children}</div>
    </div>
    {hasNew && <button type="button" className="message-history__new" onClick={toLatest}>New Messages</button>}
  </div>;
}
