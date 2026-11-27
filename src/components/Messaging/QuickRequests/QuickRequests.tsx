import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { MessageRequestType } from '../../../api/messaging';
import { Button } from '../../Button/Button';
import './QuickRequests.css';

interface QuickRequestsProps {
  shelterName: string;
  animals: Array<{ id: string; name: string; species: string; breed?: string; age_category?: string; sex?: string }>;
  initialType?: MessageRequestType | null;
  initialPetId?: string | null;
  onApplyTemplate: (payload: {
    request_type: MessageRequestType;
    related_pet?: string | null;
    request_metadata: Record<string, any>;
    content: string;
  }) => void;
}

const OPTIONS: Array<{ type: MessageRequestType; label: string }> = [
  { type: 'add_animal', label: 'Request to Add an Animal' },
  { type: 'update_animal', label: 'Request Animal Information Update' },
  { type: 'update_shelter', label: 'Request Shelter Information Update' },
  { type: 'update_photo', label: 'Request Photograph Update' },
  { type: 'remove_animal', label: 'Request Animal Listing Removal' },
  { type: 'general', label: 'General Inquiry' },
];

export function QuickRequests({
  shelterName,
  animals,
  initialType = null,
  initialPetId = null,
  onApplyTemplate,
}: QuickRequestsProps) {
  const [activeType, setActiveType] = useState<MessageRequestType | null>(initialType);
  const [selectedPetId, setSelectedPetId] = useState(initialPetId || '');
  const [animalName, setAnimalName] = useState('');
  const [species, setSpecies] = useState('dog');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('young');
  const [sex, setSex] = useState('male');
  const [size, setSize] = useState('medium');
  const [color, setColor] = useState('');
  const [description, setDescription] = useState('');
  const [personality, setPersonality] = useState('');
  const [healthInfo, setHealthInfo] = useState('');
  const [vaccinationStatus, setVaccinationStatus] = useState('unknown');
  const [specialCare, setSpecialCare] = useState('');
  const [notes, setNotes] = useState('');
  const [reason, setReason] = useState('Animal is no longer available');

  useEffect(() => {
    if (initialType) setActiveType(initialType);
    if (initialPetId) setSelectedPetId(initialPetId);
  }, [initialType, initialPetId]);

  const handleSelectOption = (type: MessageRequestType) => {
    if (type === 'general') {
      setActiveType(null);
      onApplyTemplate({
        request_type: 'general',
        related_pet: null,
        request_metadata: {},
        content: 'General Inquiry:\n',
      });
      return;
    }
    setActiveType((prev) => (prev === type ? null : type));
  };

  const handlePrepareMessage = () => {
    if (!activeType) return;
    const pet = animals.find((a) => a.id === selectedPetId);

    if (activeType === 'add_animal') {
      const content = [
        'Request to Add an Animal',
        `Shelter: ${shelterName}`,
        `Animal Name: ${animalName || '(to be filled)'}`,
        `Species: ${species}`,
        `Breed: ${breed || 'N/A'}`,
        `Age: ${age}`,
        `Sex: ${sex}`,
        `Size: ${size}`,
        `Color: ${color || 'N/A'}`,
        `Description: ${description || '(to be filled)'}`,
        `Personality: ${personality || 'N/A'}`,
        `Health Information: ${healthInfo || 'N/A'}`,
        `Vaccination Status: ${vaccinationStatus}`,
        `Special Care Requirements: ${specialCare || 'None specified'}`,
        `Additional Notes: ${notes || 'None'}`,
      ].join('\n');
      onApplyTemplate({
        request_type: 'add_animal',
        related_pet: null,
        request_metadata: {
          name: animalName,
          species,
          breed,
          age_category: age,
          sex,
          size,
          color,
          description,
          personality,
          health_notes: healthInfo,
          vaccination_status: vaccinationStatus,
          special_care: specialCare,
        },
        content,
      });
    } else if (activeType === 'update_animal') {
      const content = [
        'Request Animal Information Update',
        `Shelter: ${shelterName}`,
        `Animal: ${pet ? `${pet.name} (${pet.species})` : '(select animal)'}`,
        `Requested Changes: ${description || '(specify changes)'}`,
        `Reason: ${notes || 'Information update'}`,
      ].join('\n');
      onApplyTemplate({
        request_type: 'update_animal',
        related_pet: pet?.id || null,
        request_metadata: { pet_id: pet?.id, pet_name: pet?.name },
        content,
      });
    } else if (activeType === 'update_shelter') {
      const content = [
        'Request Shelter Information Update',
        `Shelter: ${shelterName}`,
        `Fields to Update: ${description || '(e.g. phone, address, operating hours, logo)'}`,
        `Additional Notes: ${notes || 'None'}`,
      ].join('\n');
      onApplyTemplate({
        request_type: 'update_shelter',
        related_pet: null,
        request_metadata: { shelter_name: shelterName },
        content,
      });
    } else if (activeType === 'update_photo') {
      const content = [
        'Request Photograph Update',
        `Shelter: ${shelterName}`,
        `Animal: ${pet ? `${pet.name} (${pet.species})` : '(select animal)'}`,
        `Requested Photo Changes: ${description || 'Please replace/add attached photographs.'}`,
        `Additional Notes: ${notes || 'Attach new photos below before sending.'}`,
      ].join('\n');
      onApplyTemplate({
        request_type: 'update_photo',
        related_pet: pet?.id || null,
        request_metadata: { pet_id: pet?.id, pet_name: pet?.name },
        content,
      });
    } else if (activeType === 'remove_animal') {
      const content = [
        'Request Animal Listing Removal / Archival',
        `Shelter: ${shelterName}`,
        `Animal: ${pet ? `${pet.name} (${pet.species})` : '(select animal)'}`,
        `Reason: ${reason}`,
        `Additional Notes: ${notes || 'None'}`,
      ].join('\n');
      onApplyTemplate({
        request_type: 'remove_animal',
        related_pet: pet?.id || null,
        request_metadata: { pet_id: pet?.id, pet_name: pet?.name, reason },
        content,
      });
    }
    setActiveType(null);
  };

  return (
    <div>
      <div className="msg-quick-bar">
        {OPTIONS.map((opt) => (
          <button
            key={opt.type}
            type="button"
            onClick={() => handleSelectOption(opt.type)}
            className="msg-quick-btn"
          >
            {opt.label}
          </button>
        ))}
      </div>

      {activeType && (
        <div className="msg-quick-form">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold">
              {OPTIONS.find((o) => o.type === activeType)?.label} (Draft into Composer)
            </span>
            <button
              type="button"
              onClick={() => setActiveType(null)}
              className="text-[var(--text-muted)] cursor-pointer"
              aria-label="Close request builder"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeType === 'add_animal' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                type="text"
                value={animalName}
                onChange={(e) => setAnimalName(e.target.value)}
                placeholder="Animal Name *"
                className="dash-input"
              />
              <select value={species} onChange={(e) => setSpecies(e.target.value)} className="dash-select">
                <option value="dog">Dog</option>
                <option value="cat">Cat</option>
                <option value="other">Other</option>
              </select>
              <input
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Breed (e.g. Aspin)"
                className="dash-input"
              />
              <select value={age} onChange={(e) => setAge(e.target.value)} className="dash-select">
                <option value="puppy_kitten">Puppy / Kitten</option>
                <option value="young">Young</option>
                <option value="adult">Adult</option>
                <option value="senior">Senior</option>
              </select>
              <select value={sex} onChange={(e) => setSex(e.target.value)} className="dash-select">
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="unknown">Unknown</option>
              </select>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Color / Markings"
                className="dash-input"
              />
              <input
                type="text"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="Size (small/medium/large)"
                className="dash-input"
              />
              <input
                type="text"
                value={personality}
                onChange={(e) => setPersonality(e.target.value)}
                placeholder="Personality"
                className="dash-input"
              />
              <input
                type="text"
                value={healthInfo}
                onChange={(e) => setHealthInfo(e.target.value)}
                placeholder="Health / Spay status"
                className="dash-input"
              />
              <select aria-label="Vaccination status" value={vaccinationStatus} onChange={e => setVaccinationStatus(e.target.value)} className="dash-select">
                <option value="unknown">Vaccination status unknown</option>
                <option value="vaccinated">Vaccinated</option>
                <option value="not_vaccinated">Not vaccinated</option>
              </select>
              <input aria-label="Special care requirements" value={specialCare} onChange={e => setSpecialCare(e.target.value)} placeholder="Special care requirements" className="dash-input" />
            </div>
          )}

          {(activeType === 'update_animal' || activeType === 'update_photo' || activeType === 'remove_animal') && (
            <select
              value={selectedPetId}
              onChange={(e) => setSelectedPetId(e.target.value)}
              className="dash-select text-xs"
            >
              <option value="">Select an animal from {shelterName}...</option>
              {animals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.species}{a.breed ? ` · ${a.breed}` : ''})
                </option>
              ))}
            </select>
          )}

          {activeType === 'remove_animal' && (
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="dash-select text-xs">
              <option value="Animal is no longer available">Animal is no longer available</option>
              <option value="Animal was transferred">Animal was transferred</option>
              <option value="Duplicate listing">Duplicate listing</option>
              <option value="Incorrect information">Incorrect information</option>
              <option value="Other reason">Other reason</option>
            </select>
          )}

          {activeType !== 'remove_animal' && (
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                activeType === 'add_animal'
                  ? 'Animal description...'
                  : 'Describe the requested updates...'
              }
              className="dash-textarea text-xs"
            />
          )}

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional notes (optional)..."
            className="dash-input text-xs"
          />

          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setActiveType(null)}>
              Cancel
            </Button>
            <Button type="button" size="sm" variant="primary" onClick={handlePrepareMessage}
              disabled={['update_animal', 'update_photo', 'remove_animal'].includes(activeType) && !animals.some(a => a.id === selectedPetId)}>
              Prepare Message
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
