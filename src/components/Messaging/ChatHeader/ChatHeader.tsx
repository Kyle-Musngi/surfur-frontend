import { SafeImage } from '../../SafeImage/SafeImage';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import './ChatHeader.css';

interface ChatHeaderProps {
  title: string;
  subtitle: string;
  avatarUrl?: string | null;
  verified?: boolean;
  onBackMobile?: () => void;
}

export function ChatHeader({ title, subtitle, avatarUrl, verified, onBackMobile }: ChatHeaderProps) {
  return (
    <header className="msg-chat-header">
      <div className="msg-chat-header__left">
        {onBackMobile && (
          <button
            type="button"
            onClick={onBackMobile}
            className="lg:hidden p-1.5 rounded-lg bg-[#E9FFE4] dark:bg-[#223323] text-[#1F5B25] dark:text-[#D4FFC6] border border-[#BCE8AD] dark:border-[#3A5A3C] cursor-pointer"
            aria-label="Back to Conversations"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        <SafeImage
          src={avatarUrl || '/images/surfur-logo.jpg'}
          alt={title}
          className="msg-chat-header__avatar"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/images/sulfor-logo.jpeg';
          }}
        />
        <div className="min-w-0">
          <div className="msg-chat-header__title truncate">
            <span className="truncate">{title}</span>
            {verified && <ShieldCheck className="h-4 w-4 text-[#246A2B] dark:text-[#D4FFC6] shrink-0" />}
          </div>
          <div className="msg-chat-header__subtitle truncate">{subtitle}</div>
        </div>
      </div>
    </header>
  );
}
