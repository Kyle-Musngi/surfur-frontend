import { SafeImage } from '../../SafeImage/SafeImage';
import { Search } from 'lucide-react';
import type { MessagingConversation } from '../../../api/messaging';
import { formatDate } from '../../../utils/formatters';
import './ConversationList.css';

interface ConversationListProps {
  conversations: MessagingConversation[];
  selectedId: string | null;
  search: string;
  unreadOnly: boolean;
  sheltersWithoutConv?: Array<{ id: string; name: string }>;
  onSearchChange: (val: string) => void;
  onUnreadOnlyChange: (val: boolean) => void;
  onSelect: (conv: MessagingConversation) => void;
  onStartWithShelter?: (shelterId: string) => void;
}

export function ConversationList({
  conversations,
  selectedId,
  search,
  unreadOnly,
  sheltersWithoutConv = [],
  onSearchChange,
  onUnreadOnlyChange,
  onSelect,
  onStartWithShelter,
}: ConversationListProps) {
  return (
    <aside className="msg-conv-list" aria-label="Shelter Conversations">
      <div className="msg-conv-list__top">
        <div className="relative">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search shelters..."
            className="dash-input dash-input--with-icon w-full text-xs"
          />
        </div>
        <div className="msg-conv-list__tabs">
          <button
            type="button"
            onClick={() => onUnreadOnlyChange(false)}
            className={`msg-conv-tab ${!unreadOnly ? 'msg-conv-tab--active' : ''}`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => onUnreadOnlyChange(true)}
            className={`msg-conv-tab ${unreadOnly ? 'msg-conv-tab--active' : ''}`}
          >
            Unread
          </button>
        </div>
        {sheltersWithoutConv.length > 0 && onStartWithShelter && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onStartWithShelter(e.target.value);
            }}
            className="dash-select w-full text-xs"
            aria-label="Start conversation with shelter"
          >
            <option value="">+ Start conversation with shelter...</option>
            {sheltersWithoutConv.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="msg-conv-items">
        {conversations.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            No conversations found.
          </div>
        ) : (
          conversations.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelect(conv)}
              className={`msg-conv-item ${selectedId === conv.id ? 'msg-conv-item--active' : ''}`}
            >
              <SafeImage
                src={conv.shelter_logo || '/images/surfur-logo.jpg'}
                alt={conv.shelter_name}
                className="msg-conv-avatar"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/images/sulfor-logo.jpeg';
                }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold truncate">{conv.shelter_name}</span>
                  {conv.last_message && (
                    <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                      {formatDate(conv.last_message.created_at)}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <span className="text-[11px] text-[var(--text-muted)] truncate">
                    {conv.last_message?.content || 'No messages yet'}
                  </span>
                  {conv.unread_count > 0 && (
                    <span className="msg-conv-unread-badge">{conv.unread_count}</span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
