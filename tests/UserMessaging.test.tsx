import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AnimalReferenceCard } from '../src/components/Messaging/AnimalReferenceCard/AnimalReferenceCard';
import { AdoptionReferenceCard } from '../src/components/Messaging/AdoptionReferenceCard/AdoptionReferenceCard';
import { QuickTemplates } from '../src/components/Messaging/QuickTemplates/QuickTemplates';
import { MessageBubble } from '../src/components/Messaging/MessageBubble/MessageBubble';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

it('renders AnimalReferenceCard with correct View Animal Details link and handles unavailable animals', async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <AnimalReferenceCard
          pet={{
            id: 'pet-1',
            name: 'Bantay',
            species: 'dog',
            breed: 'Aspin',
            age_category: 'young',
            adoption_status: 'available',
            primary_image: '/media/pets/bantay.jpg',
          }}
          viewerRole="adopter"
        />
        <AnimalReferenceCard
          pet={{
            id: 'pet-2',
            name: 'Archived Pet',
            adoption_status: 'archived',
            unavailable: true,
          }}
          viewerRole="adopter"
        />
      </MemoryRouter>
    )
  );
  expect(host.textContent).toContain('Bantay');
  expect(host.querySelector('a[href="/pets/pet-1"]')).not.toBeNull();
  expect(host.textContent).toContain('currently unavailable or archived');
  expect(host.querySelector('a[href="/pets/pet-2"]')).toBeNull();
});

it('renders AdoptionReferenceCard with application reference and role-appropriate link', async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <AdoptionReferenceCard
          inquiry={{
            id: 'inq-1',
            reference_number: 'APP-2026-001',
            status: 'under_review',
            pet_id: 'pet-1',
            pet_name: 'Bantay',
            created_at: new Date().toISOString(),
          }}
          viewerRole="shelter_admin"
        />
      </MemoryRouter>
    )
  );
  expect(host.textContent).toContain('APP-2026-001');
  expect(host.textContent).toContain('Bantay');
  expect(host.querySelector('a[href="/shelter/adoptions"]')).not.toBeNull();
});

it('populates editable QuickTemplates for adopters and shelter admins without auto-sending', async () => {
  const onSelect = vi.fn();
  await act(async () =>
    root.render(<QuickTemplates mode="adopter" petName="Bantay" onSelectTemplate={onSelect} />)
  );
  const btn = [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Is this animal still available?')
  )!;
  await act(async () => btn.click());
  expect(onSelect).toHaveBeenCalledWith(expect.stringContaining('Bantay'));

  const onReply = vi.fn();
  await act(async () =>
    root.render(<QuickTemplates mode="shelter_admin" petName="Bantay" onSelectTemplate={onReply} />)
  );
  const replyBtn = [...host.querySelectorAll('button')].find((b) =>
    b.textContent?.includes('Arrange meet-and-greet')
  )!;
  await act(async () => replyBtn.click());
  expect(onReply).toHaveBeenCalledWith(expect.stringContaining('meet-and-greet'));
});

it('renders MessageBubble with animal and adoption references and read receipt', async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <MessageBubble
          isOwn={true}
          viewerRole="adopter"
          message={{
            id: 'm1',
            conversation: 'c1',
            sender: 'u1',
            sender_name: 'Adopter One',
            sender_role: 'adopter',
            content: 'Hello shelter!',
            request_type: 'general',
            related_pet_detail: {
              id: 'pet-1',
              name: 'Bantay',
              adoption_status: 'available',
            },
            related_inquiry_detail: {
              id: 'inq-1',
              reference_number: 'APP-2026-001',
              status: 'submitted',
              pet_id: 'pet-1',
              pet_name: 'Bantay',
              created_at: new Date().toISOString(),
            },
            attachments: [],
            is_read: true,
            created_at: new Date().toISOString(),
          }}
        />
      </MemoryRouter>
    )
  );
  expect(host.textContent).toContain('Hello shelter!');
  expect(host.textContent).toContain('Bantay');
  expect(host.textContent).toContain('APP-2026-001');
  expect(host.textContent).toContain('Read');
});
