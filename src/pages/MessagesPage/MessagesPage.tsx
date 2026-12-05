import { ReportDialog } from '../../components/Complaints/ReportDialog';
import { complaintApi } from '../../api/complaints';
import { useConversationDraft } from '../../components/Messaging/useConversationDraft';
import { MessageHistory } from '../../components/Messaging/MessageHistory';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, ArrowLeft, Flag, MessageCircle, Search, ExternalLink } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  userMessagingApi,
  type MessagingMessage,
  type UserMessagingConversation,
} from '../../api/messaging';
import { getApiErrorMessage } from '../../api/client';
import { useConversationMessages, mergeMessages } from '../../components/Messaging/useConversationMessages';
import { MessageBubble } from '../../components/Messaging/MessageBubble/MessageBubble';
import { MessageComposer } from '../../components/Messaging/MessageComposer/MessageComposer';
import { QuickTemplates } from '../../components/Messaging/QuickTemplates/QuickTemplates';
import { SafeImage } from '../../components/SafeImage/SafeImage';
import { Spinner } from '../../components/Spinner/Spinner';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import './MessagesPage.css';

function formatDayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function MessagesPage() {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const initialConvId = searchParams.get('conv');
  const initialShelterId = searchParams.get('shelter');
  const initialPetId = searchParams.get('pet');
  const initialInquiryId = searchParams.get('inquiry');

  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConvId);
  const currentConversation = useRef(selectedConvId);
  currentConversation.current = selectedConvId;
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'unread' | 'archived'>('all');
  const [pendingPetId, setPendingPetId] = useState<string | null>(initialPetId);
  const [pendingInquiryId, setPendingInquiryId] = useState<string | null>(initialInquiryId);
  const { composerText, setComposerText, composerFiles, setComposerFiles } = useConversationDraft(selectedConvId);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayloads, setFailedPayloads] = useState<Record<string, FormData>>({});
  const [reportingOpen, setReportingOpen] = useState(false);
  const [reportedMessageId, setReportedMessageId] = useState<string | undefined>();
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  // Auto-open or create conversation when arriving from Animal Details, Shelter Profile, or Application
  useEffect(() => {
    if (!isAuthenticated || !initialShelterId) return;
    let active = true;
    userMessagingApi
      .getOrCreateConversation({ shelter_id: initialShelterId })
      .then((conv) => {
        if (!active) return;
        setSelectedConvId(conv.id);
        queryClient.invalidateQueries({ queryKey: ['user-conversations'] });
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to open conversation with this shelter.'));
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, initialShelterId, queryClient]);

  useEffect(() => {
    if (initialConvId) setSelectedConvId(initialConvId);
  }, [initialConvId]);

  const { data: convData, isLoading: loadingConvs } = useQuery({
    queryKey: ['user-conversations', search, tab],
    queryFn: () =>
      userMessagingApi.listConversations({
        search: search || undefined,
        unread_only: tab === 'unread' ? true : undefined,
        archived: tab === 'archived',
      }),
    enabled: isAuthenticated && user?.role === 'adopter',
    refetchInterval: () => (document.hidden ? false : 15000),
  });

  const conversations: UserMessagingConversation[] = useMemo(() => convData?.results || [], [convData]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  const { messages, setMessages, historyAvailable, loadingHistory, loadHistory, loadingMessages, syncError } =
    useConversationMessages(selectedConvId, user?.id, 'user');


  const handleSelectConv = (convId: string) => {
    setSelectedConvId(convId);
    setError(null);
    setReportFeedback(null);
    setReportingOpen(false);
    setSearchParams({ conv: convId }, { replace: true });
  };

  const handleSend = async (retryLocalId?: string, retryFd?: FormData) => {
    if (!selectedConvId || sending) return;
    const isRetry = Boolean(retryLocalId && retryFd);
    if (!isRetry && !composerText.trim() && composerFiles.length === 0) return;

    const clientId = retryLocalId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const fd = retryFd || new FormData();
    if (!isRetry) {
      fd.append('content', composerText.trim());
      fd.append('client_id', clientId);
      if (pendingPetId) fd.append('related_pet', pendingPetId);
      if (pendingInquiryId) fd.append('related_inquiry', pendingInquiryId);
      composerFiles.forEach((f) => fd.append('attachments', f));
    }

    const optimisticMsg: MessagingMessage = {
      id: clientId,
      conversation: selectedConvId,
      sender: user?.id || '',
      sender_name: user?.full_name || 'You',
      sender_role: 'adopter',
      content: (fd.get('content') as string) || '',
      request_type: 'general',
      attachments: [],
      is_read: false,
      created_at: new Date().toISOString(),
      local_status: 'sending',
      client_id: clientId,
    };

    if (!isRetry) {
      setMessages((prev) => [...prev, optimisticMsg]);
      setComposerText('');
      setComposerFiles([]);
    } else {
      setMessages((prev) => prev.map((m) => (m.id === clientId ? { ...m, local_status: 'sending' } : m)));
    }

    setSending(true);
    setError(null);
    try {
      const saved = await userMessagingApi.sendMessage(selectedConvId, fd);
      if (currentConversation.current !== selectedConvId) return;
      setMessages((prev) => mergeMessages(prev.filter((m) => m.id !== clientId), [saved]));
      setPendingPetId(null);
      setPendingInquiryId(null);
      queryClient.invalidateQueries({ queryKey: ['user-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['user-messaging-unread-count'] });
    } catch (err) {
      if (currentConversation.current !== selectedConvId) return;
      setFailedPayloads((prev) => ({ ...prev, [clientId]: fd }));
      setMessages((prev) => prev.map((m) => (m.id === clientId ? { ...m, local_status: 'failed' } : m)));
      setError(getApiErrorMessage(err, 'Failed to send message.'));
    } finally {
      setSending(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!activeConv) return;
    try {
      await userMessagingApi.archiveConversation(activeConv.id, !activeConv.is_archived);
      queryClient.invalidateQueries({ queryKey: ['user-conversations'] });
      setSelectedConvId(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update archive status.'));
    }
  };



  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center space-y-4">
        <MessageCircle className="h-12 w-12 text-[#F4435A] mx-auto" />
        <h2 className="text-xl font-bold text-[#352633] dark:text-[#FCE4EC]">Sign In to Message Shelters</h2>
        <p className="text-xs text-[#786875] dark:text-[#C9B8C7]">
          Log in to your SurFur account to chat privately with verified rescue shelters.
        </p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl text-xs font-bold bg-[#D4FFC6] text-[#1F5B25]">
          Log In Now
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#352633] dark:text-[#FCE4EC]">Messages</h1>
          <p className="text-xs text-[#786875] dark:text-[#C9B8C7]">
            Private conversations with verified rescue shelters. Refreshes automatically every 6 seconds.
          </p>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}
      {syncError && !error && <ErrorMessage message={syncError} />}
      {reportFeedback && (
        <div className="p-3 rounded-xl bg-[#E9FFE4] text-[#1F5B25] border border-[#9BE087] text-xs font-semibold">
          {reportFeedback}
        </div>
      )}

      <div className={`messenger-shell ${selectedConvId ? 'messenger-shell--thread-open' : ''}`}>
        {/* Left: Conversation List */}
        <aside className="messenger-sidebar" aria-label="Shelter conversations">
          <div className="messenger-sidebar__top">
            <div className="relative">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shelters..."
                className="dash-input dash-input--with-icon w-full text-xs"
              />
            </div>
            <div className="messenger-tabs">
              {(['all', 'unread', 'archived'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`messenger-tab ${tab === t ? 'messenger-tab--active' : ''}`}
                >
                  {t === 'all' ? 'All' : t === 'unread' ? 'Unread' : 'Archived'}
                </button>
              ))}
            </div>
          </div>

          <div className="messenger-conv-list">
            {loadingConvs ? (
              <div className="py-10 flex justify-center">
                <Spinner size="md" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-muted)] space-y-2">
                <p>No shelter conversations yet.</p>
                <Link to="/pets" className="text-[#F4435A] font-bold hover:underline inline-block">
                  Browse Animals to Message a Shelter
                </Link>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelectConv(conv.id)}
                  className={`messenger-conv-item ${selectedConvId === conv.id ? 'messenger-conv-item--active' : ''}`}
                >
                  <div className="messenger-conv-avatar">
                    <SafeImage src={conv.shelter_logo ?? undefined} alt={conv.shelter_name} />
                  </div>
                  <div className="messenger-conv-meta">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate text-[var(--text-main)]">
                        {conv.shelter_name}
                      </span>
                      {conv.last_message?.created_at && (
                        <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                          {new Date(conv.last_message.created_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[11px] text-[var(--text-muted)] truncate">
                        {conv.last_message?.content || 'Start the conversation...'}
                      </span>
                      {conv.unread_count > 0 && (
                        <span className="messenger-unread-badge">{conv.unread_count}</span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Right: Active Thread */}
        <section className="messenger-thread" aria-label="Active conversation">
          {!selectedConvId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--text-muted)] gap-2">
              <MessageCircle className="h-10 w-10 text-[#FF81AB]" />
              <p className="text-sm font-bold text-[var(--text-main)]">Select a shelter conversation</p>
              <p className="text-xs max-w-sm">
                Choose an existing conversation on the left, or click Message Shelter on any animal or shelter page.
              </p>
            </div>
          ) : (
            <>
              <header className="messenger-thread__header">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedConvId(null)}
                    className="lg:hidden p-1.5 rounded-lg border border-[var(--border-color)] text-[var(--text-main)]"
                    aria-label="Back to Messages"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  {activeConv && (
                    <div className="messenger-conv-avatar">
                      <SafeImage src={activeConv.shelter_logo ?? undefined} alt={activeConv.shelter_name} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold truncate text-[var(--text-main)]">
                      {activeConv?.shelter_name || 'Shelter Conversation'}
                    </h2>
                    {activeConv && (
                      <Link
                        to={`/shelters/${activeConv.shelter_slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F4435A] dark:text-[#F48FB1] hover:underline"
                      >
                        View Shelter Profile <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeConv && (
                    <>
                      <button
                        type="button"
                        onClick={handleArchiveToggle}
                        className="p-2 rounded-lg border border-[var(--border-color)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
                        title={activeConv.is_archived ? 'Unarchive conversation' : 'Archive conversation'}
                      >
                        {activeConv.is_archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportingOpen((v) => !v)}
                        className="p-2 rounded-lg border border-[var(--border-color)] text-xs font-semibold text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                        title="Report Shelter"
                      >
                        <Flag className="h-4 w-4" /><span className="hidden sm:inline text-xs">Report Shelter</span>
                      </button>
                    </>
                  )}
                </div>
              </header>

              {reportingOpen && activeConv && <ReportDialog context={{shelterId: activeConv.shelter_id, shelterName: activeConv.shelter_name, shelterLogo: activeConv.shelter_logo, conversationId: activeConv.id, messages, selectedMessageId: reportedMessageId, source: 'chat'}} onClose={() => {setReportingOpen(false);setReportedMessageId(undefined);}}/>}

              {(pendingPetId || pendingInquiryId) && (
                <div className="px-4 py-2 bg-[#E9FFE4] dark:bg-[#223323] border-b border-[#9BE087] text-[11px] font-bold text-[#1F5B25] dark:text-[#D4FFC6] flex items-center justify-between gap-2">
                  <span>
                    {pendingInquiryId
                      ? 'Your next message will attach your adoption application reference.'
                      : 'Your next message will attach the selected animal reference card.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPetId(null);
                      setPendingInquiryId(null);
                    }}
                    className="underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}

              <MessageHistory className="messenger-messages" conversationId={selectedConvId} messages={messages}>
                {historyAvailable && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => void loadHistory()}
                      disabled={loadingHistory}
                      className="text-xs font-semibold px-3 py-1 rounded-full border border-[var(--border-color)]"
                    >
                      {loadingHistory ? 'Loading older messages...' : 'Load older messages'}
                    </button>
                  </div>
                )}

                {loadingMessages && messages.length === 0 ? (
                  <div className="py-12 flex justify-center">
                    <Spinner size="md" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    No messages yet. Use a quick inquiry below or type your message to start chatting.
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const prev = messages[idx - 1];
                    const showDate =
                      !prev || new Date(prev.created_at).toDateString() !== new Date(msg.created_at).toDateString();
                    return (
                      <div key={msg.id} className="flex flex-col gap-2">
                        {showDate && (
                          <div className="messenger-date-sep">
                            <span>{formatDayLabel(msg.created_at)}</span>
                          </div>
                        )}
                        <MessageBubble
                          message={msg}
                          onReport={!msg.local_status ? () => {setReportedMessageId(msg.id);setReportingOpen(true);} : undefined}
                          isOwn={msg.sender === user?.id}
                          viewerRole="adopter"
                          onRetry={
                            msg.local_status === 'failed' && failedPayloads[msg.id]
                              ? () => handleSend(msg.id, failedPayloads[msg.id])
                              : undefined
                          }
                        />
                      </div>
                    );
                  })
                )}
              </MessageHistory>

              <QuickTemplates
                mode="adopter"
                inquiryRef={activeConv?.active_inquiries?.[0]?.reference_number}
                onSelectTemplate={(text) => setComposerText(text)}
              />

              {activeConv && <div className="px-3 py-2 text-xs border-t border-[var(--border-color)]">
                <button type="button" onClick={async () => {
                  if (!window.confirm(activeConv.blocked_by_me ? 'Remove your block? The other participant may still have an independent block.' : 'Block ordinary messaging? History, adoption records and essential notifications will remain available.')) return;
                  try { await complaintApi.block(activeConv.id, !activeConv.blocked_by_me); await queryClient.invalidateQueries({queryKey: ['user-conversations']}); await queryClient.invalidateQueries({queryKey: ['shelter-user-conversations']}); }
                  catch (err) { setError(getApiErrorMessage(err)); }
                }}>{activeConv.blocked_by_me ? 'Unblock communication' : 'Block communication'}</button>
                {activeConv.blocked && <p role="status">Ordinary messaging is blocked. Use adoption application updates for ongoing obligations, or your private report page for safety concerns.</p>}
              </div>}
              <MessageComposer
                disabled={Boolean(activeConv?.blocked)}
                text={composerText}
                onTextChange={setComposerText}
                files={composerFiles}
                onFilesChange={setComposerFiles}
                onSend={() => handleSend()}
                sending={sending}
                onError={(msg) => setError(msg || null)}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
