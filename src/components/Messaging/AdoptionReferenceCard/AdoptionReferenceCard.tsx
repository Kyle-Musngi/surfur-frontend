import { Link } from 'react-router-dom';
import { FileCheck2, ExternalLink } from 'lucide-react';
import type { RelatedInquiryDetail } from '../../../api/messaging';
import { INQUIRY_STATUS_LABELS } from '../../../utils/constants';
import './AdoptionReferenceCard.css';

interface AdoptionReferenceCardProps {
  inquiry: RelatedInquiryDetail;
  viewerRole?: 'adopter' | 'shelter_admin';
}

export function AdoptionReferenceCard({ inquiry, viewerRole = 'adopter' }: AdoptionReferenceCardProps) {
  const targetUrl = viewerRole === 'shelter_admin' ? '/shelter/adoptions' : '/inquiries';
  const statusLabel = INQUIRY_STATUS_LABELS[inquiry.status] || inquiry.status;

  return (
    <div className="adoption-ref-card">
      <div className="adoption-ref-card__header">
        <span className="adoption-ref-card__ref">
          <FileCheck2 className="h-3.5 w-3.5 text-[#1F5B25] dark:text-[#D4FFC6]" />
          {inquiry.reference_number || 'Application'}
        </span>
        <span className="adoption-ref-card__status">{statusLabel}</span>
      </div>
      {inquiry.pet_name && (
        <p className="adoption-ref-card__pet">Animal: {inquiry.pet_name}</p>
      )}
      <Link to={targetUrl} className="adoption-ref-card__link">
        View Application <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}
