import { IMAGE_ACCEPT, isSupportedImage } from '../../../utils/imageUploads';
import React, { useRef } from 'react';
import { Image as ImageIcon, Paperclip, Send, X } from 'lucide-react';
import './MessageComposer.css';

interface MessageComposerProps {
  text: string;
  onTextChange: (val: string) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  sending: boolean;
  disabled?: boolean;
  onSend: () => void;
  onError: (msg: string) => void;
}

export function MessageComposer({
  text,
  onTextChange,
  files,
  onFilesChange,
  sending,
  disabled = false,
  onSend,
  onError,
}: MessageComposerProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);


  const handleSelectFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (files.length + incoming.length > 5) {
      onError('Maximum 5 attachments allowed per message.');
      return;
    }
    const next = [...files];
    for (const f of incoming) {
      const ext = f.name.split('.').pop()?.toLowerCase() || '';
      const isImg = isSupportedImage(f);
      const isPdf = ext === 'pdf';
      if (!isImg && !isPdf) {
        onError(`Unsupported format "${f.name}". Use a supported raster image or PDF.`);
        return;
      }
      if (isImg && f.size > 5 * 1024 * 1024) {
        onError(`Image "${f.name}" exceeds the 5 MB limit.`);
        return;
      }
      if (isPdf && f.size > 10 * 1024 * 1024) {
        onError(`PDF "${f.name}" exceeds the 10 MB limit.`);
        return;
      }
      next.push(f);
    }
    const total = next.reduce((acc, item) => acc + item.size, 0);
    if (total > 20 * 1024 * 1024) {
      onError('Total attachment size cannot exceed 20 MB.');
      return;
    }
    onFilesChange(next);
  };

  const canSend = (text.trim().length > 0 || files.length > 0) && !sending && !disabled;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <div className="msg-composer">
      {files.length > 0 && (
        <div className="msg-composer__previews">
          {files.map((f, idx) => (
            <span key={`${f.name}-${idx}`} className="msg-composer__chip">
              <span className="truncate max-w-[160px]">{f.name}</span>
              <button
                type="button"
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
                aria-label={`Remove ${f.name}`}
                className="cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="msg-composer__bar">
        <input
          ref={imageInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => {
            handleSelectFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            handleSelectFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          disabled={disabled}
          onClick={() => imageInputRef.current?.click()}
          className="msg-composer__icon-btn"
          title="Attach photograph (supported raster formats, max 5 MB)"
          aria-label="Attach photograph"
        >
          <ImageIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => docInputRef.current?.click()}
          className="msg-composer__icon-btn"
          title="Attach PDF document (max 10 MB)"
          aria-label="Attach document"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <textarea
          disabled={disabled}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          aria-label="Message"
          placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
          className="msg-composer__input"
        />

        <button
          type="button"
          aria-label="Send message"
          disabled={!canSend}
          onClick={onSend}
          className="msg-composer__send-btn"
        >
          <Send className="h-4 w-4" />
          <span>{sending ? 'Processing / Sending...' : 'Send'}</span>
        </button>
      </div>
    </div>
  );
}
