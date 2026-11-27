import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Edit3, MessageCircle, PlusCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { messagingApi, type MessagingConversation, type MessagingMessage } from '../../../api/messaging';
import { adminService } from '../../../services/adminService';
import { getApiErrorMessage } from '../../../api/client';
import { ConversationList } from '../../../components/Messaging/ConversationList/ConversationList';
import { ChatHeader } from '../../../components/Messaging/ChatHeader/ChatHeader';
import { MessageBubble } from '../../../components/Messaging/MessageBubble/MessageBubble';
import { MessageComposer } from '../../../components/Messaging/MessageComposer/MessageComposer';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './ShelterMessages.css';

export function ShelterMessages() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(searchParams.get('conv'));
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [messages, setMessages] = useState<MessagingMessage[]>([]);
  const [composerText, setComposerText] = useState('');
  const [composerFiles, setComposerFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayloads, setFailedPayloads] = useState<Record<string, FormData>>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: convsData, isLoading: loadingConvs } = useQuery({
    queryKey: ['admin-conversations', search, unreadOnly],
    queryFn: () => messagingApi.listConversations({ search: search || undefined, unread_only: unreadOnly }),
    refetchInterval: 10000,
  });

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-for-messaging'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const conversations = useMemo(() => convsData?.results || [], [convsData]);
  const selectedConv: MessagingConversation | null = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  const sheltersWithoutConv = useMemo(() => {
    const existingIds = new Set(conversations.map((c) => c.shelter_id));
    return (sheltersData?.results || [])
      .filter((s: any) => !s.is_archived && !existingIds.has(s.id))
      .map((s: any) => ({ id: s.id, name: s.name }));
  }, [conversations, sheltersData]);

  // Load selected conversation messages & mark read
  useEffect(() => {
    if (!selectedConvId) {
      setMessages([]);
      return;
    }
    let active = true;
    messagingApi
      .getMessages(selectedConvId)
      .then((res) => {
        if (!active) return;
        setMessages(res.results || []);
        messagingApi.markRead(selectedConvId).then(() => {
          queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
          queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
        });
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err));
      });
    return () => {
      active = false;
    };
  }, [selectedConvId, queryClient]);

  // Incremental polling every 6 seconds when tab visible
  useEffect(() => {
    if (!selectedConvId) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const lastReal = [...messages].reverse().find((m) => !m.local_status);
      const since = lastReal?.created_at;
      messagingApi
        .getMessages(selectedConvId, since ? { since } : undefined)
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
            messagingApi.markRead(selectedConvId).then(() => {
              queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
              queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
            });
          }
        })
        .catch(() => {});
    }, 6000);
    return () => window.clearInterval(timer);
  }, [selectedConvId, messages, queryClient]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleStartWithShelter = async (shelterId: string) => {
    try {
      const conv = await messagingApi.getOrCreateConversation(shelterId);
      await queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
      setSelectedConvId(conv.id);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const sendPayload = async (formData: FormData, tempId: string) => {
    if (!selectedConvId) return;
    setSending(true);
    setError(null);
    try {
      const saved = await messagingApi.sendMessage(selectedConvId, formData);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
      setFailedPayloads((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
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
    if (!selectedConvId || sending) return;
    const trimmed = composerText.trim();
    if (!trimmed && composerFiles.length === 0) return;

    const clientId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fd = new FormData();
    fd.append('content', trimmed);
    fd.append('request_type', 'general');
    fd.append('client_id', clientId);
    composerFiles.forEach((f) => fd.append('attachments', f));

    const optimistic: MessagingMessage = {
      id: clientId,
      conversation: selectedConvId,
      sender: user?.id || '',
      sender_name: user?.full_name || 'SurFur Administrator',
      sender_role: 'platform_admin',
      content: trimmed,
      request_type: 'general',
      attachments: [],
      is_read: false,
      created_at: new Date().toISOString(),
      local_status: 'sending',
    };

    setMessages((prev) => [...prev, optimistic]);
    setComposerText('');
    setComposerFiles([]);
    await sendPayload(fd, clientId);
  };

  const renderAdminActions = (msg: MessagingMessage) => {
    if (!selectedConv || msg.sender_role !== 'shelter_admin') return null;
    if (msg.request_type === 'add_animal') {
      const meta = encodeURIComponent(JSON.stringify(msg.request_metadata || {}));
      return (
        <div className="flex flex-wrap gap-1.5">
          <Link
            to={`/admin/animals/add?shelter=${selectedConv.shelter_id}&prefill=${meta}`}
            className="admin-msg-action-btn"
          >
            <PlusCircle className="h-3.5 w-3.5" /> Open Add Animal
          </Link>
        </div>
      );
    }
    if ((msg.request_type === 'update_animal' || msg.request_type === 'update_photo' || msg.request_type === 'remove_animal') && msg.related_pet) {
      return (
        <div className="flex flex-wrap gap-1.5">
          <Link to={`/admin/animals/${msg.related_pet}/edit`} className="admin-msg-action-btn">
            <Edit3 className="h-3.5 w-3.5" /> Open Edit Animal
          </Link>
        </div>
      );
    }
    if (msg.request_type === 'update_shelter') {
      return (
        <div className="flex flex-wrap gap-1.5">
          <Link to={`/admin/shelters/${selectedConv.shelter_id}/edit`} className="admin-msg-action-btn">
            <Building2 className="h-3.5 w-3.5" /> Open Shelter Management
          </Link>
        </div>
      );
    }
    return null;
  };

  if (loadingConvs) {
    return (
      <div className="py-16 flex justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="dash-section">
      {error && <ErrorMessage message={error} />}

      <div className="admin-inbox-shell">
        <div className={`${selectedConvId ? 'hidden lg:block' : 'block'} h-full min-h-0`}>
          <ConversationList
            conversations={conversations}
            selectedId={selectedConvId}
            search={search}
            unreadOnly={unreadOnly}
            sheltersWithoutConv={sheltersWithoutConv}
            onSearchChange={setSearch}
            onUnreadOnlyChange={setUnreadOnly}
            onSelect={(conv) => setSelectedConvId(conv.id)}
            onStartWithShelter={handleStartWithShelter}
          />
        </div>

        <div className={`${selectedConvId ? 'flex' : 'hidden lg:flex'} admin-inbox-thread`}>
          {selectedConv ? (
            <>
              <ChatHeader
                title={selectedConv.shelter_name}
                subtitle={
                  selectedConv.shelter_admins.map((a) => a.full_name).join(', ') ||
                  'Shelter Administrator'
                }
                avatarUrl={selectedConv.shelter_logo}
                onBackMobile={() => setSelectedConvId(null)}
              />

              <div className="admin-inbox-messages">
                {messages.length === 0 ? (
                  <div className="m-auto text-center text-xs text-[var(--text-muted)]">
                    No messages in this conversation yet. Send a message below.
                  </div>
                ) : (
                  messages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isOwn={msg.sender_role === 'platform_admin'}
                      adminActions={renderAdminActions(msg)}
                      onRetry={() => {
                        const fd = failedPayloads[msg.id];
                        if (fd) sendPayload(fd, msg.id);
                      }}
                    />
                  ))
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
            </>
          ) : (
            <div className="m-auto text-center max-w-sm p-6 space-y-2 text-[var(--text-muted)]">
              <MessageCircle className="h-10 w-10 mx-auto opacity-40" />
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Select a Shelter Conversation
              </p>
              <p className="text-xs">
                Choose a shelter from the left panel or start a new conversation to communicate with Shelter Administrators.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
