import { SafeImage } from '../../SafeImage/SafeImage';
import { useEffect, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { messagingApi, type MessagingAttachment } from '../../../api/messaging';
import './AttachmentPreview.css';

function AuthenticatedAttachmentItem({ attachment }: { attachment: MessagingAttachment }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    if (attachment.file_type === 'image') {
      messagingApi
        .fetchAttachmentBlob(attachment.id)
        .then((blob) => {
          if (!active) return;
          createdUrl = URL.createObjectURL(blob);
          setBlobUrl(createdUrl);
        })
        .catch(() => {
          if (active) setFailed(true);
        });
    }
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [attachment.id, attachment.file_type]);

  const handleDownload = async () => {
    try {
      const blob = await messagingApi.fetchAttachmentBlob(attachment.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.original_filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // silent fallback
    }
  };

  if (attachment.file_type === 'image') {
    if (failed) {
      return (
        <button type="button" onClick={handleDownload} className="msg-attachment-pdf-btn">
          <Download className="h-3.5 w-3.5" />
          <span>{attachment.original_filename}</span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={handleDownload}
        className="msg-attachment-img-btn"
        title={`Download ${attachment.original_filename}`}
      >
        {blobUrl ? (
          <SafeImage src={blobUrl} alt={attachment.original_filename} className="msg-attachment-img" />
        ) : (
          <div className="msg-attachment-img flex items-center justify-center text-[11px] text-[var(--text-muted)]">
            Loading...
          </div>
        )}
      </button>
    );
  }

  return (
    <button type="button" onClick={handleDownload} className="msg-attachment-pdf-btn">
      <FileText className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate max-w-[180px]">{attachment.original_filename}</span>
      <Download className="h-3 w-3 shrink-0 opacity-70" />
    </button>
  );
}

export function AttachmentPreview({ attachments }: { attachments: MessagingAttachment[] }) {
  if (!attachments || attachments.length === 0) return null;
  return (
    <div className="msg-attachments-list">
      {attachments.map((att) => (
        <AuthenticatedAttachmentItem key={att.id} attachment={att} />
      ))}
    </div>
  );
}
