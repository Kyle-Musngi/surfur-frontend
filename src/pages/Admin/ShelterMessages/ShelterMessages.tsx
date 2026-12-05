import { useConversationDraft } from '../../../components/Messaging/useConversationDraft';
import { MessageHistory } from '../../../components/Messaging/MessageHistory';
import { useConversationMessages, mergeMessages } from '../../../components/Messaging/useConversationMessages';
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
  const { composerText, setComposerText, composerFiles, setComposerFiles } = useConversationDraft(selectedConvId);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayloads, setFailedPayloads] = useState<Record<string, FormData>>({});
  const currentConversation = useRef(selectedConvId);
  const selectConversation = (id: string | null) => {
    currentConversation.current = id;
    setSelectedConvId(id);
    setError(null);
    setSending(false);
  };

  const requestedShelter = searchParams.get('shelter');
  useEffect(() => {
    if (!requestedShelter) return;
    let active = true;
    messagingApi.getOrCreateConversation(requestedShelter).then(conv => {
      if (active) { currentConversation.current = conv.id; setSelectedConvId(conv.id); queryClient.invalidateQueries({queryKey:['admin-conversations']}); }
    }).catch(err => {if(active)setError(getApiErrorMessage(err));});
    return () => {active=false;};
  }, [requestedShelter, queryClient]);

  const { data: convsData, isLoading: loadingConvs, error: inboxError } = useQuery({
    queryKey: ['admin-conversations', search, unreadOnly],
    queryFn: () => messagingApi.listConversations({ search: search || undefined, unread_only: unreadOnly }),
    refetchInterval: 10000,
  });

  const { data: sheltersData } = useQuery({
    queryKey: ['admin-shelters-for-messaging'],
    queryFn: () => adminService.listShelters({ page_size: 100 }),
  });

  const conversations = useMemo(() => convsData?.results || [], [convsData]);
  const { data: selectedConv = null, error: detailError } = useQuery<MessagingConversation | null>({
    queryKey: ['admin-conversation', selectedConvId, user?.id],
    queryFn: () => messagingApi.getConversation(selectedConvId!),
    enabled: !!selectedConvId,
  });

  const sheltersWithoutConv = useMemo(() => {
    const existingIds = new Set(conversations.map((c) => c.shelter_id));
    return (sheltersData?.results || [])
      .filter((s: any) => !s.is_archived && !existingIds.has(s.id))
      .map((s: any) => ({ id: s.id, name: s.name }));
  }, [conversations, sheltersData]);

  const { messages, setMessages, historyAvailable, loadingHistory, loadHistory, loadingMessages, syncError } = useConversationMessages(selectedConvId, user?.id);


  const handleStartWithShelter = async (shelterId: string) => {
    try {
      const conv = await messagingApi.getOrCreateConversation(shelterId);
      await queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
      selectConversation(conv.id);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const sendPayload = async (formData: FormData, tempId: string) => {
    if (!selectedConvId) return;
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const saved = await messagingApi.sendMessage(selectedConvId, formData);
      if (currentConversation.current !== selectedConvId) return;
      setMessages((prev) => mergeMessages(prev.filter(m => m.id !== tempId), [saved]));
      setFailedPayloads((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
      queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['messaging-unread-count'] });
    } catch (err) {
      if (currentConversation.current !== selectedConvId) return;
      setError(getApiErrorMessage(err));
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, local_status: 'failed' } : m))
      );
      setFailedPayloads((prev) => ({ ...prev, [tempId]: formData }));
    } finally {
      if (currentConversation.current === selectedConvId) setSending(false);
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
      client_id: clientId,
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
      {(error || syncError) && <ErrorMessage message={error || syncError || ""} />}
      {(inboxError || detailError) && <ErrorMessage message={getApiErrorMessage(inboxError || detailError)} />}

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
            onSelect={(conv) => selectConversation(conv.id)}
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
                onBackMobile={() => selectConversation(null)}
              />

              <MessageHistory className="admin-inbox-messages" conversationId={selectedConvId} messages={messages}>
          {loadingMessages && <Spinner size="sm" />}
          {historyAvailable && <button type="button" className="msg-quick-btn" disabled={loadingHistory} onClick={loadHistory}>{loadingHistory ? "Loading..." : "Load older messages"}</button>}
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
              </MessageHistory>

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
