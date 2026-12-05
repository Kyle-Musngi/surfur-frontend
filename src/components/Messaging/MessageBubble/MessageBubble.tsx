import { OptionsMenu } from '../ConversationOptions';
import { Flag, Check, CheckCheck, Clock, RotateCcw } from 'lucide-react';
import type { MessagingMessage } from '../../../api/messaging';
import { AttachmentPreview } from '../AttachmentPreview/AttachmentPreview';
import { AnimalReferenceCard } from '../AnimalReferenceCard/AnimalReferenceCard';
import { AdoptionReferenceCard } from '../AdoptionReferenceCard/AdoptionReferenceCard';
import './MessageBubble.css';

const REQUEST_LABELS: Record<string, string> = {
  add_animal: 'Request: Add Animal',
  update_animal: 'Request: Update Animal Info',
  update_shelter: 'Request: Update Shelter Info',
  update_photo: 'Request: Update Photograph',
  remove_animal: 'Request: Remove/Archive Animal',
};

interface MessageBubbleProps {
  message: MessagingMessage;
  isOwn: boolean;
  viewerRole?: 'adopter' | 'shelter_admin' | 'platform_admin';
  onRetry?: () => void;
  onReport?: () => void;
  adminActions?: React.ReactNode;
}

export function MessageBubble({
  message,
  isOwn,
  viewerRole = 'adopter',
  onRetry,
  onReport,
  adminActions,
}: MessageBubbleProps) {
  const timeStr = new Date(message.created_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`msg-row ${isOwn ? 'msg-row--outgoing' : 'msg-row--incoming'}`}>
      <div className={`msg-bubble ${isOwn ? 'msg-bubble--outgoing' : 'msg-bubble--incoming'}`}>
        {message.request_type && message.request_type !== 'general' && (
          <div className="msg-request-tag">
            {REQUEST_LABELS[message.request_type] || message.request_type}
          </div>
        )}
        {message.related_pet_detail && (
          <AnimalReferenceCard pet={message.related_pet_detail} viewerRole={viewerRole} />
        )}
        {message.related_inquiry_detail && viewerRole !== 'platform_admin' && (
          <AdoptionReferenceCard inquiry={message.related_inquiry_detail} viewerRole={viewerRole} />
        )}
        {message.content && <div>{message.content}</div>}
        <AttachmentPreview attachments={message.attachments || []} />
        {adminActions && <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10">{adminActions}</div>}
      </div>
      {onReport && !isOwn && !message.local_status && <OptionsMenu label="Message options"><button type="button" role="menuitem" onClick={onReport}><Flag size={16} />Report Message</button></OptionsMenu>}
      <div className="msg-meta">
        <span>{message.sender_name}</span>
        <span>·</span>
        <span>{timeStr}</span>
        {isOwn && (
          <>
            {message.local_status === 'sending' ? (
              <span className="inline-flex items-center gap-0.5">
                <Clock className="h-3 w-3" /> Sending
              </span>
            ) : message.local_status === 'failed' ? (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-0.5 text-red-600 font-bold cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" /> Failed · Retry
              </button>
            ) : message.is_read ? (
              <span className="inline-flex items-center gap-0.5 text-[#1F5B25] dark:text-[#D4FFC6] font-bold">
                <CheckCheck className="h-3.5 w-3.5" /> Read
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5">
                <Check className="h-3 w-3" /> Sent
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
