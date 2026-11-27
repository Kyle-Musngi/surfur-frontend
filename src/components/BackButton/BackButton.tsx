import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import './BackButton.css';

interface BackButtonProps {
  label: string;
  to?: string;
  onClick?: () => void;
  className?: string;
}

export function BackButton({ label, to, onClick, className = '' }: BackButtonProps) {
  const classes = `surfur-back-btn ${className}`.trim();

  if (to) {
    return (
      <Link to={to} className={classes}>
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={classes}>
      <ArrowLeft className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}

