import { useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { getPetPrimaryImageUrl, resolveMediaUrl } from '../../utils/media';
import { SafeImage } from '../SafeImage/SafeImage';
import { StatusBadge } from '../StatusBadge/StatusBadge';
import { formatDate } from '../../utils/formatters';
import './AnimalProfile.css';

export function AnimalImageGallery({ pet }: { pet: any }) {
  const primary = getPetPrimaryImageUrl(pet);
  const images = [...new Set<string>([primary, ...(pet.images || []).map((image: any) => resolveMediaUrl(image.image_url))].filter(Boolean))];
  const [index, setIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const selected = Math.min(index, Math.max(0, images.length - 1));
  const currentUrl = images[selected];
  const currentUnavailable = !currentUrl || Boolean(failedUrls[currentUrl]);
  const preview = useRef<HTMLDialogElement>(null);
  const move = (step: number) => setIndex((selected + step + images.length) % images.length);
  const keys = (event: React.KeyboardEvent) => {
    if (images.length < 2) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
  };
  const countLabel = !images.length
    ? 'No photograph provided'
    : currentUnavailable
      ? images.length === 1
        ? 'Photograph unavailable (1 stored record)'
        : `${selected + 1} / ${images.length} photographs (unavailable)`
      : `${selected + 1} / ${images.length} photographs`;

  return <section className="animal-gallery" aria-label={`${pet.name} photograph gallery`} onKeyDown={keys}>
    <button
      type="button"
      className="animal-gallery__main"
      disabled={currentUnavailable}
      onClick={() => { if (!currentUnavailable) preview.current?.showModal(); }}
      aria-label={currentUnavailable ? 'Photograph unavailable' : 'Open full-size photograph'}
    >
      <SafeImage
        src={currentUrl}
        alt={pet.name}
        loading="eager"
        onStatusChange={(status) => {
          if (!currentUrl) return;
          setFailedUrls((prev) => {
            const nextVal = status === 'unavailable';
            if (Boolean(prev[currentUrl]) === nextVal) return prev;
            return { ...prev, [currentUrl]: nextVal };
          });
        }}
      />
      {!currentUnavailable && <span className="animal-gallery__expand"><Expand size={18} /> View full size</span>}
    </button>
    <div className="animal-gallery__controls">
      <span>{countLabel}</span>
      {images.length > 1 && <div className="animal-profile__actions">
        <button type="button" aria-label="Previous photograph" onClick={() => move(-1)}><ChevronLeft size={20} /></button>
        <button type="button" aria-label="Next photograph" onClick={() => move(1)}><ChevronRight size={20} /></button>
      </div>}
    </div>
    {images.length > 1 && <div className="animal-gallery__thumbnails">{images.map((url, i) => <button key={url} type="button" onClick={() => setIndex(i)} aria-label={`Select photograph ${i + 1}`} aria-pressed={selected === i}>
      <SafeImage src={url} alt={`${pet.name}, photograph ${i + 1}`} />
    </button>)}</div>}
    <dialog ref={preview} className="animal-gallery__dialog" aria-label={`${pet.name} full-size photograph`}>
      <button type="button" className="animal-gallery__close" aria-label="Close photograph preview" onClick={() => preview.current?.close()}><X /></button>
      <SafeImage src={currentUnavailable ? undefined : currentUrl} alt={pet.name} />
      {images.length > 1 && <div className="animal-profile__actions">
        <button type="button" onClick={() => move(-1)} aria-label="Previous full-size photograph"><ChevronLeft /> Previous</button>
        <button type="button" onClick={() => move(1)} aria-label="Next full-size photograph">Next <ChevronRight /></button>
      </div>}
    </dialog>
  </section>;
}

const display = (value: unknown) => value === undefined || value === null || value === '' ? 'Not Provided' : String(value).replaceAll('_', ' ');
const yesNo = (value: unknown) => typeof value === 'boolean' ? value ? 'Yes' : 'No' : 'Not Provided';

export function AnimalProfile({ pet, actions, notice }: { pet: any; actions?: ReactNode; notice?: ReactNode }) {
  const facts = [
    ['Animal Name', pet.name], ['Species', pet.species], ['Breed', pet.breed],
    ['Age', pet.age_category], ['Sex', pet.sex], ['Size', pet.size], ['Color / Markings', pet.color],
    ['Assigned Shelter', pet.shelter_name], ['Availability', pet.adoption_status],
    ['Publication Status', pet.is_published ? 'Published' : 'Unpublished'],
    ['Date Added', pet.created_at ? formatDate(pet.created_at) : null],
    ['Last Updated', pet.updated_at ? formatDate(pet.updated_at) : null],
  ];
  return <article className="animal-profile">
    <header className="animal-profile__header">
      <div><p className="animal-profile__eyebrow">Animal Details</p><h2>{pet.name}</h2>
        <p className="capitalize">{[pet.species, pet.breed, pet.age_category, pet.sex, pet.size].filter(Boolean).map(display).join(' · ')}</p>
        <div className="animal-profile__actions"><StatusBadge status={pet.adoption_status} />
          <StatusBadge status={pet.is_published ? 'public' : 'draft'} label={pet.is_published ? 'Published' : 'Unpublished'} /></div>
      </div><div className="animal-profile__actions">{actions}</div>
    </header>
    {notice}
    <div className="animal-profile__grid">
      <div className="dash-panel"><AnimalImageGallery key={pet.id} pet={pet} /></div>
      <section className="dash-panel"><h3>Basic Information</h3><dl className="animal-profile__facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{display(value)}</dd></div>)}</dl></section>
    </div>
    <section className="dash-panel"><h3>Medical and Care Information</h3>
      <dl className="animal-profile__facts animal-profile__medical">{[
        ['Vaccinated', pet.is_vaccinated], ['Spayed / Neutered', pet.is_sterilized],
        ['Dewormed', pet.is_dewormed], ['Special Care Required', pet.has_special_needs],
      ].map(([label, value]) => <div key={String(label)}><dt>{label}</dt><dd>{yesNo(value)}</dd></div>)}</dl>
      <h4>Health and Care Notes</h4><p>{display(pet.health_notes)}</p>
      <h4>Special Care Requirements</h4><p>{display(pet.special_needs_description)}</p>
    </section>
    <div className="animal-profile__grid">
      <section className="dash-panel"><h3>Description</h3><p>{display(pet.description)}</p></section>
      <section className="dash-panel"><h3>Personality and Temperament</h3><p>{display(pet.personality)}</p></section>
    </div>
    {pet.rescue_story && <section className="dash-panel"><h3>Rescue Story</h3><p>{pet.rescue_story}</p></section>}
  </article>;
}
