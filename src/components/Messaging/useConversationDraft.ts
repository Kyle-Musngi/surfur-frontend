import { useState } from 'react';

/** Keep unsent text and attachments per conversation for the lifetime of the inbox. */
export function useConversationDraft(conversationId: string | null) {
  const [drafts, setDrafts] = useState<Record<string, { text: string; files: File[] }>>({});
  const key = conversationId || '';
  const draft = drafts[key] || { text: '', files: [] };
  const setText = (text: string) => setDrafts(all => ({ ...all, [key]: { ...(all[key] || { files: [] }), text } }));
  const setFiles = (files: File[]) => setDrafts(all => ({ ...all, [key]: { ...(all[key] || { text: '' }), files } }));
  return { composerText: draft.text, setComposerText: setText, composerFiles: draft.files, setComposerFiles: setFiles };
}
