import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import './QuickTemplates.css';

interface QuickTemplatesProps {
  mode: 'adopter' | 'shelter_admin';
  petName?: string | null;
  inquiryRef?: string | null;
  onSelectTemplate: (text: string) => void;
}

export function QuickTemplates({ mode, petName, inquiryRef, onSelectTemplate }: QuickTemplatesProps) {
  const [expanded, setExpanded] = useState(true);
  const animalLabel = petName ? ` ${petName}` : ' this animal';
  const appLabel = inquiryRef ? ` (${inquiryRef})` : '';

  const templates =
    mode === 'adopter'
      ? [
          {
            label: 'Is this animal still available?',
            text: `Hello! Is${animalLabel} still available for adoption?`,
          },
          {
            label: 'What are the adoption requirements?',
            text: `Hello! What are the adoption requirements for${animalLabel}?`,
          },
          {
            label: 'Can I schedule a shelter visit?',
            text: 'Hello! Can I schedule a shelter visit to meet your rescued animals?',
          },
          {
            label: 'Can I meet this animal?',
            text: `Hello! Would it be possible to arrange a meet-and-greet with${animalLabel}?`,
          },
          {
            label: 'May I ask about my adoption application?',
            text: `Hello! May I ask for an update regarding my adoption application${appLabel}?`,
          },
          {
            label: 'What are your shelter operating hours?',
            text: 'Hello! What are your shelter operating hours for visitors?',
          },
          {
            label: 'General Inquiry',
            text: 'Hello! I have a quick question for your shelter team.',
          },
        ]
      : [
          {
            label: 'Available for adoption',
            text: `Hello! Yes,${animalLabel} is currently available for adoption.`,
          },
          {
            label: 'Complete adoption application',
            text: 'Please complete the adoption application on SurFur so our team can review your details.',
          },
          {
            label: 'Review adoption requirements',
            text: 'Please review our adoption requirements listed on our SurFur shelter profile before your visit.',
          },
          {
            label: 'Arrange meet-and-greet',
            text: `We can arrange a meet-and-greet appointment${petName ? ` with ${petName}` : ''}. What day and time works best for you?`,
          },
          {
            label: 'Application under review',
            text: `Your adoption application${appLabel} is currently under review by our shelter team. We will update you soon.`,
          },
          {
            label: 'Thank you for contacting us',
            text: 'Thank you for contacting our shelter! Please let us know if you have any other questions.',
          },
        ];

  return (
    <div className="quick-templates" aria-label={mode === 'adopter' ? 'Quick inquiry templates' : 'Quick reply templates'}>
      <button type="button" className="quick-templates__label" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        <Sparkles className="h-3.5 w-3.5 text-[#F4435A] dark:text-[#F48FB1]" />
        {mode === 'adopter' ? 'Quick Inquiries:' : 'Quick Replies:'}
      {expanded ? ' Hide' : ' Show'}
      </button>
      <div className="quick-templates__list" hidden={!expanded}>
        {templates.map((tpl) => (
          <button
            key={tpl.label}
            type="button"
            className="quick-templates__btn"
            onClick={() => onSelectTemplate(tpl.text)}
          >
            {tpl.label}
          </button>
        ))}
      </div>
    </div>
  );
}
