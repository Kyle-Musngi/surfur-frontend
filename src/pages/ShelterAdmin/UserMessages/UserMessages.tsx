import { ReportDialog } from '../../../components/Complaints/ReportDialog';
import { complaintApi } from '../../../api/complaints';
import { useConversationDraft } from '../../../components/Messaging/useConversationDraft';
import { MessageHistory } from '../../../components/Messaging/MessageHistory';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, ArrowLeft, Flag, MessageCircle, Search, User } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import {
  userMessagingApi,
  type MessagingMessage,
  type UserMessagingConversation,
} from '../../../api/messaging';
import { getApiErrorMessage } from '../../../api/client';
import { useConversationMessages, mergeMessages } from '../../../components/Messaging/useConversationMessages';
import { MessageBubble } from '../../../components/Messaging/MessageBubble/MessageBubble';
import { MessageComposer } from '../../../components/Messaging/MessageComposer/MessageComposer';
import { QuickTemplates } from '../../../components/Messaging/QuickTemplates/QuickTemplates';
import { Spinner } from '../../../components/Spinner/Spinner';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import '../../MessagesPage/MessagesPage.css';
import './UserMessages.css';

function formatDayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function UserMessages() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const initialConvId = searchParams.get('conv');
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConvId);
  const currentConversation = useRef(selectedConvId);
  currentConversation.current = selectedConvId;
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'unread' | 'archived'>('all');
  const { composerText, setComposerText, composerFiles, setComposerFiles } = useConversationDraft(selectedConvId);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPayloads, setFailedPayloads] = useState<Record<string, FormData>>({});
  const [reportingOpen, setReportingOpen] = useState(false);
  const [reportedMessageId, setReportedMessageId] = useState<string | undefined>();
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialConvId) setSelectedConvId(initialConvId);
  }, [initialConvId]);

  const { data: convData, isLoading: loadingConvs } = useQuery({
    queryKey: ['shelter-user-conversations', search, tab],
    queryFn: () =>
      userMessagingApi.listConversations({
        search: search || undefined,
        unread_only: tab === 'unread' ? true : undefined,
        archived: tab === 'archived',
      }),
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
      composerFiles.forEach((f) => fd.append('attachments', f));
    }

    const optimisticMsg: MessagingMessage = {
      id: clientId,
      conversation: selectedConvId,
      sender: user?.id || '',
      sender_name: user?.full_name || 'Shelter Admin',
      sender_role: 'shelter_admin',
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
      queryClient.invalidateQueries({ queryKey: ['shelter-user-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['user-messaging-unread-count'] });
    } catch (err) {
      if (currentConversation.current !== selectedConvId) return;
      setFailedPayloads((prev) => ({ ...prev, [clientId]: fd }));
      setMessages((prev) => prev.map((m) => (m.id === clientId ? { ...m, local_status: 'failed' } : m)));
      setError(getApiErrorMessage(err, 'Failed to send reply.'));
    } finally {
      setSending(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!activeConv) return;
    try {
      await userMessagingApi.archiveConversation(activeConv.id, !activeConv.is_archived);
      queryClient.invalidateQueries({ queryKey: ['shelter-user-conversations'] });
      setSelectedConvId(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update archive status.'));
    }
  };



  return (
    <div className="dash-section">
      <div>
        <h2 className="text-lg font-black">User Messages</h2>
        <p className="text-xs text-[var(--text-muted)]">
          Private messages from registered adopters and visitors regarding your assigned shelter. Separate from Contact Administrator.
        </p>
      </div>

      {error && <ErrorMessage message={error} />}
      {syncError && !error && <ErrorMessage message={syncError} />}
      {reportFeedback && (
        <div className="dash-alert-banner dash-alert-banner--success">
          <span>{reportFeedback}</span>
        </div>
      )}

      <div className={`messenger-shell ${selectedConvId ? 'messenger-shell--thread-open' : ''}`}>
        <aside className="messenger-sidebar" aria-label="User conversations">
          <div className="messenger-sidebar__top">
            <div className="relative">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name..."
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
              <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                No user messages yet.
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
                    <User className="h-4 w-4" />
                  </div>
                  <div className="messenger-conv-meta">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs truncate text-[var(--text-main)]">
                        {conv.participant_name}
                      </span>
                      {conv.last_message?.created_at && (
                        <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                          {new Date(conv.last_message.created_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[11px] text-[var(--text-muted)] truncate">
                        {conv.last_message?.content || 'No messages yet'}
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

        <section className="messenger-thread" aria-label="User message thread">
          {!selectedConvId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--text-muted)] gap-2">
              <MessageCircle className="h-10 w-10 text-[#FF81AB]" />
              <p className="text-sm font-bold text-[var(--text-main)]">Select a user conversation</p>
              <p className="text-xs max-w-sm">
                Messages from adopters asking about animals, shelter visits, or adoption applications appear here.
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
                    aria-label="Back to User Messages"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="messenger-conv-avatar">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold truncate text-[var(--text-main)]">
                      {activeConv?.participant_name || 'Registered User'}
                    </h3>
                    {activeConv?.active_inquiries && activeConv.active_inquiries.length > 0 && (
                      <p className="text-[11px] text-[#1F5B25] dark:text-[#D4FFC6] font-semibold truncate">
                        Application: {activeConv.active_inquiries[0].reference_number} ({activeConv.active_inquiries[0].pet_name})
                      </p>
                    )}
                  </div>
                </div>
                {activeConv && (
                  <div className="flex items-center gap-1.5 shrink-0">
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
                      title="Report User"
                    >
                      <Flag className="h-4 w-4" /><span className="hidden sm:inline text-xs">Report User</span>
                    </button>
                  </div>
                )}
              </header>

              {reportingOpen && activeConv && <ReportDialog context={{shelterId: activeConv.shelter_id, shelterName: activeConv.shelter_name, reportedUserName: activeConv.participant_name, shelterLogo: activeConv.shelter_logo, conversationId: activeConv.id, messages, selectedMessageId: reportedMessageId, source: 'chat'}} onClose={() => {setReportingOpen(false);setReportedMessageId(undefined);}}/>}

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
                    No messages in this thread yet.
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
                          isOwn={msg.sender_role === 'shelter_admin'}
                          viewerRole="shelter_admin"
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
                mode="shelter_admin"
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
