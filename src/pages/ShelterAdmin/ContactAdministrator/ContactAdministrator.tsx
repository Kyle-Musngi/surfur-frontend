import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import {
  messagingApi,
  type MessageRequestType,
  type MessagingMessage,
} from '../../../api/messaging';
import { shelterAdminService } from '../../../services/shelterAdminService';
import { getApiErrorMessage } from '../../../api/client';
import { extractResults } from '../../../utils/apiHelpers';
import { ChatHeader } from '../../../components/Messaging/ChatHeader/ChatHeader';
import { QuickRequests } from '../../../components/Messaging/QuickRequests/QuickRequests';
import { MessageBubble } from '../../../components/Messaging/MessageBubble/MessageBubble';
import { MessageComposer } from '../../../components/Messaging/MessageComposer/MessageComposer';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './ContactAdministrator.css';

export function ContactAdministrator() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const shelterSlug = user?.assigned_shelter?.slug || '';
  const shelterName = user?.assigned_shelter?.name || 'Your Shelter';

  const initialType = (searchParams.get('type') as MessageRequestType) || null;
  const initialPetId = searchParams.get('pet') || null;

  const [messages, setMessages] = useState<MessagingMessage[]>([]);
  const [composerText, setComposerText] = useState('');
  const [composerFiles, setComposerFiles] = useState<File[]>([]);
  const [requestType, setRequestType] = useState<MessageRequestType>('general');
  const [relatedPetId, setRelatedPetId] = useState<string | null>(initialPetId);
  const [requestMetadata, setRequestMetadata] = useState<Record<string, any>>({});
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayloads, setFailedPayloads] = useState<Record<string, FormData>>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: convData, isLoading: loadingConv } = useQuery({
    queryKey: ['shelter-admin-conversation'],
    queryFn: () => messagingApi.getOrCreateConversation(),
    enabled: !!shelterSlug,
  });

  const { data: animalsData } = useQuery({
    queryKey: ['shelter-animals-for-chat', shelterSlug],
    queryFn: () => shelterAdminService.listMyAnimals(shelterSlug),
    enabled: !!shelterSlug,
  });

  const conversationId = convData?.id || null;
  const animals = useMemo(() => extractResults<any>(animalsData).filter((a) => !a.is_archived), [animalsData]);

  // Initial load & mark read
  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    messagingApi
      .getMessages(conversationId)
      .then((res) => {
        if (!active) return;
        setMessages(res.results || []);
        messagingApi.markRead(conversationId).then(() => {
          queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
        });
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [conversationId, queryClient]);

  // Incremental polling every 6 seconds when tab visible
  useEffect(() => {
    if (!conversationId) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const lastReal = [...messages].reverse().find((m) => !m.local_status);
      const since = lastReal?.created_at;
      messagingApi
        .getMessages(conversationId, since ? { since } : undefined)
        .then((res) => {
          const incoming = res.results || [];
          if (incoming.length > 0) {
            setMessages((prev) => {
              const ids = new Set(prev.map((m) => m.id));
              const merged = [...prev];
              incoming.forEach((m) => {
                if (!ids.has(m.id)) merged.push(m);
              });
              return merged;
            });
            messagingApi.markRead(conversationId).then(() => {
              queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
            });
          }
        })
        .catch(() => {});
    }, 6000);
    return () => window.clearInterval(timer);
  }, [conversationId, messages, queryClient]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendPayload = async (formData: FormData, tempId: string) => {
    if (!conversationId) return;
    setSending(true);
    setError(null);
    try {
      const saved = await messagingApi.sendMessage(conversationId, formData);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
      setFailedPayloads((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
    } catch (err) {
      setError(getApiErrorMessage(err));
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, local_status: 'failed' } : m))
      );
      setFailedPayloads((prev) => ({ ...prev, [tempId]: formData }));
    } finally {
      setSending(false);
    }
  };

  const handleSend = async () => {
    if (!conversationId || sending) return;
    const trimmed = composerText.trim();
    if (!trimmed && composerFiles.length === 0) return;

    const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fd = new FormData();
    fd.append('content', trimmed);
    fd.append('request_type', requestType);
    fd.append('client_id', clientId);
    if (relatedPetId) fd.append('related_pet', relatedPetId);
    if (Object.keys(requestMetadata).length > 0) {
      fd.append('request_metadata', JSON.stringify(requestMetadata));
    }
    composerFiles.forEach((f) => fd.append('attachments', f));

    const optimistic: MessagingMessage = {
      id: clientId,
      conversation: conversationId,
      sender: user?.id || '',
      sender_name: user?.full_name || 'You',
      sender_role: 'shelter_admin',
      content: trimmed,
      request_type: requestType,
      related_pet: relatedPetId,
      request_metadata: requestMetadata,
      attachments: [],
      is_read: false,
      created_at: new Date().toISOString(),
      local_status: 'sending',
    };

    setMessages((prev) => [...prev, optimistic]);
    setComposerText('');
    setComposerFiles([]);
    setRequestType('general');
    setRelatedPetId(null);
    setRequestMetadata({});

    await sendPayload(fd, clientId);
  };

  if (!shelterSlug) {
    return (
      <div className="dash-alert-banner dash-alert-banner--warning">
        <span>No shelter assigned to your account. Contact the SurFur Platform Administrator.</span>
      </div>
    );
  }

  if (loadingConv) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="dash-section">
      {error && <ErrorMessage message={error} />}

      <div className="shelter-chat-shell">
        <ChatHeader
          title="SurFur Administrator"
          subtitle="Official Platform Support"
          verified
        />

        <QuickRequests
          shelterName={shelterName}
          animals={animals}
          initialType={initialType}
          initialPetId={initialPetId}
          onApplyTemplate={(tpl) => {
            setRequestType(tpl.request_type);
            setRelatedPetId(tpl.related_pet || null);
            setRequestMetadata(tpl.request_metadata);
            setComposerText(tpl.content);
          }}
        />

        <div className="shelter-chat-messages">
          {messages.length === 0 ? (
            <div className="m-auto text-center max-w-sm space-y-2 text-[var(--text-muted)]">
              <MessageCircle className="h-10 w-10 mx-auto opacity-40" />
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Start a conversation with the SurFur Administrator
              </p>
              <p className="text-xs">
                Use a quick request button above to request new animal listings, animal updates, or shelter profile updates, or type a general inquiry below.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const dateLabel = new Date(msg.created_at).toLocaleDateString();
              const prevDate =
                idx > 0 ? new Date(messages[idx - 1].created_at).toLocaleDateString() : null;
              return (
                <div key={msg.id} className="flex flex-col gap-2">
                  {dateLabel !== prevDate && <div className="msg-date-sep">{dateLabel}</div>}
                  <MessageBubble
                    message={msg}
                    isOwn={msg.sender_role === 'shelter_admin'}
                    onRetry={() => {
                      const fd = failedPayloads[msg.id];
                      if (fd) sendPayload(fd, msg.id);
                    }}
                  />
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <MessageComposer
          text={composerText}
          onTextChange={setComposerText}
          files={composerFiles}
          onFilesChange={setComposerFiles}
          sending={sending}
          onSend={handleSend}
          onError={(msg) => setError(msg)}
        />
      </div>
    </div>
  );
}
