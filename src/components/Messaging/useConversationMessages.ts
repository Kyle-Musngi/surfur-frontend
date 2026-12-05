import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { messagingApi, userMessagingApi, type MessagingMessage } from '../../api/messaging';
import { getApiErrorMessage } from '../../api/client';

// Preserve the server's microseconds, including when messages share a millisecond.
function timestamp(value: string) {
  const fraction = (value.match(/\.(\d+)/)?.[1] || '').padEnd(6, '0');
  return Date.parse(value) * 1000 + Number(fraction.slice(3, 6));
}

export function mergeMessages(current: MessagingMessage[], incoming: MessagingMessage[]) {
  const savedClients = new Set(incoming.map(m => m.client_id).filter(Boolean));
  const merged = new Map(current.filter(m => !(m.local_status && savedClients.has(m.client_id || m.id))).map(m => [m.id, m]));
  incoming.forEach(m => merged.set(m.id, m));
  return [...merged.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function useConversationMessages(
  conversationId: string | null,
  userId?: string,
  channel: 'admin' | 'user' = 'admin'
) {
  const api = channel === 'user' ? userMessagingApi : messagingApi;
  const [messages, setMessages] = useState<MessagingMessage[]>([]);
  const [historyAvailable, setHistoryAvailable] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const current = useRef(conversationId);
  const queryClient = useQueryClient();

  useEffect(() => {
    current.current = conversationId;
    // Clear the previous conversation when synchronizing a new external stream.
    // eslint-disable-next-line react/set-state-in-effect
    setMessages([]);
    setHistoryAvailable(false);
    setSyncError(null);
    if (!conversationId || !userId) return;
    let active = true;
    let since: string | undefined;
    let latestId: string | undefined;
    let markedId: string | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    const poll = async () => {
      if (!active) return;
      if (!document.hidden) {
        try {
          if (!since) setLoadingMessages(true);
          const response = await api.getMessages(conversationId, since ? { since, after_id: latestId } : undefined, controller.signal);
          if (!active) return;
          if (!since) setHistoryAvailable(!!response.next);
          const incoming = response.results || [];
          setMessages(previous => {
            const next = mergeMessages(previous, incoming).map(message =>
            response.recipient_read_at && message.sender === userId && !message.local_status
              ? { ...message, is_read: message.is_read || timestamp(message.created_at) < timestamp(response.recipient_read_at) ||
                  (timestamp(message.created_at) === timestamp(response.recipient_read_at) && message.id <= (response.recipient_read_id || '')) }
              : message
            );
            return JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
          });
          if (incoming.length) {
            since = incoming[incoming.length - 1].created_at;
            latestId = incoming[incoming.length - 1].id;
          }
          if (!document.hidden && latestId && latestId !== markedId) {
            await api.markRead(conversationId, latestId, controller.signal);
            markedId = latestId;
            if (!active) return;
            if (channel === 'user') {
              queryClient.invalidateQueries({ queryKey: ['user-messaging-unread-count'] });
              queryClient.invalidateQueries({ queryKey: ['user-conversations'] });
              queryClient.invalidateQueries({ queryKey: ['shelter-user-conversations'] });
            } else {
              queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
              queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
            }
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
          }
          setSyncError(null);
        } catch (error) {
          if (active) setSyncError(getApiErrorMessage(error));
        } finally {
          if (active) setLoadingMessages(false);
        }
      }
      if (active) timer = setTimeout(poll, 6000);
    };
    void poll();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [conversationId, userId, channel, api, queryClient]);

  const loadHistory = useCallback(async () => {
    const oldest = messages.find(m => !m.local_status);
    if (!conversationId || !oldest || loadingHistory) return;
    setLoadingHistory(true);
    try {
      const response = await api.getMessages(conversationId, { before: oldest.created_at, before_id: oldest.id });
      if (current.current !== conversationId) return;
      setMessages(previous => mergeMessages(previous, response.results));
      setHistoryAvailable(!!response.next);
      setSyncError(null);
    } catch (error) {
      if (current.current === conversationId) setSyncError(getApiErrorMessage(error));
    } finally { setLoadingHistory(false); }
  }, [conversationId, messages, loadingHistory, api]);

  return { messages, setMessages, historyAvailable, loadingHistory, loadHistory, loadingMessages, syncError };
}
