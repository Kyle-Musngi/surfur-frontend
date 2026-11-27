import './AdoptionGuidePage.css';
import { Link } from 'react-router-dom';
import {
  Globe,
  PawPrint,
  ClipboardList,
  MessageCircle,
  ClipboardCheck,
  Heart,
  Building2,
  ArrowRight,
} from 'lucide-react';

interface AdoptionStep {
  number: number;
  title: string;
  description: string;
  accent: 'green' | 'pink';
  Icon: typeof Globe;
}

const ADOPTION_STEPS: AdoptionStep[] = [
  {
    number: 1,
    title: 'Step 1: Visit the SurFur Website',
    description:
      'Open SurFur using your phone, tablet, or computer. Explore the website to discover pets currently available for adoption.',
    accent: 'green',
    Icon: Globe,
  },
  {
    number: 2,
    title: 'Step 2: Browse Available Pets',
    description:
      'Explore the available pet listings. Browse through the dogs and cats and find a companion that matches your preferences and lifestyle.',
    accent: 'pink',
    Icon: PawPrint,
  },
  {
    number: 3,
    title: 'Step 3: View Pet Information',
    description:
      'Select a pet that interests you and carefully review its available information, such as its name, age, breed, description, and other details provided by the shelter.',
    accent: 'green',
    Icon: ClipboardList,
  },
  {
    number: 4,
    title: 'Step 4: Contact the Shelter or Animal Organization',
    description:
      "Once you find a pet you wish to adopt, use the contact information or adoption instructions provided in the listing to reach the responsible shelter or animal organization. Ask about the pet's availability and adoption requirements.",
    accent: 'pink',
    Icon: MessageCircle,
  },
  {
    number: 5,
    title: 'Step 5: Complete the Adoption Requirements',
    description:
      'Coordinate with the shelter and follow its adoption process. This may include submitting an application, providing necessary information, attending an interview, or participating in a meet-and-greet.',
    accent: 'green',
    Icon: ClipboardCheck,
  },
  {
    number: 6,
    title: 'Step 6: Welcome Your New Furry Family Member!',
    description:
      'Once your adoption is approved, prepare your home and welcome your new companion. Provide proper food, shelter, veterinary care, attention, and lots of love!',
    accent: 'pink',
    Icon: Heart,
  },
];

export function AdoptionGuidePage() {
  return (
    <div className="adoption-guide-page">
      <header className="adoption-guide-header">
        <div className="adoption-guide-badge">
          <PawPrint className="h-3.5 w-3.5" aria-hidden="true" />
          <span>SurFur Adoption Guide</span>
        </div>
        <h1 className="adoption-guide-title">Your Journey to Pet Adoption</h1>
        <p className="adoption-guide-subtitle">
          Finding your new furry companion starts here. Follow these six simple steps to begin your
          adoption journey with SurFur.
        </p>
      </header>

      <section aria-label="Six-step pet adoption process" className="adoption-steps-grid">
        {ADOPTION_STEPS.map(({ number, title, description, accent, Icon }) => (
          <article
            key={number}
            className={`adoption-step-card adoption-step-card--${accent}`}
          >
            <div className="adoption-step-card-top">
              <span className="adoption-step-number-pill">Step {number} of 6</span>
              <div className="adoption-step-icon-box" aria-hidden="true">
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className="adoption-step-body">
              <h2 className="adoption-step-title">{title}</h2>
              <p className="adoption-step-desc">{description}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="adoption-guide-cta" aria-labelledby="adoption-cta-heading">
        <h2 id="adoption-cta-heading" className="adoption-guide-cta-title">
          Ready to Meet Your New Best Friend?
        </h2>
        <p className="adoption-guide-cta-desc">
          Give a loving home to a pet in need. Explore our available dogs and cats and start your
          adoption journey today.
        </p>
        <div className="adoption-guide-cta-actions">
          <Link to="/pets" className="adoption-cta-btn adoption-cta-btn--primary">
            <PawPrint className="h-4 w-4" aria-hidden="true" />
            <span>Find a Pet</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/shelters" className="adoption-cta-btn adoption-cta-btn--secondary">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Browse Shelters</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
