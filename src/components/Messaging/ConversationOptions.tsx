import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Ban, Flag, MoreVertical, ShieldCheck } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { complaintApi } from '../../api/complaints';
import { getApiErrorMessage } from '../../api/client';
import { ConfirmComplaintAction } from '../Complaints/ReportDialog';
import './ConversationOptions.css';

export function OptionsMenu({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const panel = menu.current;
    if (!panel) return;
    const toggle = (e: Event) => {
      const isOpen = (e as ToggleEvent).newState === 'open';
      setOpen(isOpen);
      if (isOpen) panel.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    };
    panel.addEventListener('toggle', toggle);
    return () => panel.removeEventListener('toggle', toggle);
  }, []);
  const close = () => { menu.current?.hidePopover(); trigger.current?.focus({ preventScroll: true }); };
  return <span className="conversation-options">
    <button ref={trigger} type="button" className="conversation-options__trigger" aria-label={label} aria-expanded={open} aria-haspopup="menu" popoverTarget={id}
      onClick={() => {
        const rect = trigger.current!.getBoundingClientRect();
        menu.current!.style.top = `${Math.min(rect.bottom + 6, window.innerHeight - 150)}px`;
        menu.current!.style.left = `${Math.max(8, Math.min(rect.right - 240, window.innerWidth - 248))}px`;
      }}><MoreVertical size={18} /></button>
    <div id={id} ref={menu} popover="auto" role="menu" aria-label={label} className="conversation-options__menu"
      onClick={close} onKeyDown={(e) => {
        const items = Array.from(menu.current!.querySelectorAll<HTMLButtonElement>('button'));
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); items[(index + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus({ preventScroll: true });
        }
        if (e.key === 'Escape') { e.preventDefault(); close(); }
      }}>{children}</div>
  </span>;
}

export function ConversationOptions({ id, blockedByMe, reportLabel, onReport }: {
  id: string; blockedByMe: boolean; reportLabel: string; onReport: () => void;
}) {
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState('');
  const action = blockedByMe ? 'Unblock Communication' : 'Block Communication';
  return <>
    <OptionsMenu label="Conversation options">
      <button type="button" role="menuitem" onClick={onReport}><Flag size={16} />{reportLabel}</button>
      <button type="button" role="menuitem" className="conversation-options__danger" onClick={() => { setError(''); setConfirm(true); }}>
        {blockedByMe ? <ShieldCheck size={16} /> : <Ban size={16} />}{action}</button>
    </OptionsMenu>
    {confirm && <ConfirmComplaintAction title={`${action}?`} confirmLabel={action} busy={busy}
      text={(blockedByMe ? 'Remove your block. If the other participant has also blocked communication, ordinary messaging will remain blocked.' : 'Blocking prevents ordinary messages from being exchanged. Existing messages, attachments, and adoption records remain available according to your permissions. You can unblock communication later.') + (error ? `\n${error}` : '')}
      onCancel={() => setConfirm(false)} onConfirm={async () => {
        if (pending.current) return;
        pending.current = true; setBusy(true); setError('');
        try {
          await complaintApi.block(id, !blockedByMe);
          await Promise.all([client.invalidateQueries({ queryKey: ['user-conversations'] }), client.invalidateQueries({ queryKey: ['shelter-user-conversations'] })]);
          setConfirm(false);
        } catch (e) { setError(getApiErrorMessage(e)); }
        finally { pending.current = false; setBusy(false); }
      }} />}
  </>;
}
