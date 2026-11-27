import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminAnimalDetails } from '../src/pages/Admin/AnimalDetails/AnimalDetails';
import { ShelterAnimalDetails } from '../src/pages/ShelterAdmin/AnimalDetails/AnimalDetails';

const mocks = vi.hoisted(() => ({ pet: { id: 'demo', name: 'Demo', shelter_slug: 'own-shelter',
  shelter_name: 'Own Shelter', images: [], adoption_status: 'available', is_published: true,
  is_vaccinated: true, health_notes: 'Annual check completed', is_archived: false }, archive: vi.fn() }));
vi.mock('../src/contexts/AuthContext', () => ({ useAuth: () => ({ user: { role: 'shelter_admin', assigned_shelter: { slug: 'own-shelter' } } }) }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mocks.pet, isLoading: false }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }), useMutation: () => ({ mutate: mocks.archive }) }));
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.pet.shelter_slug = 'own-shelter'; mocks.archive.mockClear();
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
async function mount(role: string) {
  await act(async () => root.render(<MemoryRouter initialEntries={[{ pathname: `/${role}/animals/demo`, state: { returnTo: '/admin/animals?search=Demo&species=dog' } }]}>
    <Routes><Route path="/admin/animals/:id" element={<AdminAnimalDetails />} /><Route path="/shelter/animals/:id" element={<ShelterAnimalDetails />} /></Routes>
  </MemoryRouter>));
}

it('renders the dedicated administrator profile and preserves list filters and singular actions', async () => {
  await mount('admin');
  expect(host.textContent).toContain('Back to Animals Management');
  expect(host.querySelector('a')!.getAttribute('href')).toBe('/admin/animals?search=Demo&species=dog');
  expect(host.querySelector('a[href="/admin/animals/demo/edit"]')!.textContent).toContain('Edit Animal & Photos');
  expect(host.textContent).toContain('Annual check completed');
  expect(host.textContent).toContain('Not Provided');
  const archive = [...host.querySelectorAll('button')].find(b => b.textContent === 'Archive Animal')!;
  await act(async () => archive.click());
  expect(mocks.archive).not.toHaveBeenCalled();
  expect(host.textContent).toContain('preserving adoption history');
});

it('renders shelter requests with the correct animal reference and no edit/archive controls', async () => {
  await mount('shelter');
  expect(host.textContent).toContain('Animals Listings Management');
  expect(host.querySelector('.animal-management-notice p')).not.toBeNull();
  const hrefs = [...host.querySelectorAll('a')].map((link) => link.getAttribute('href'));
  for (const type of ['update_animal', 'update_photo']) expect(hrefs).toContain(`/shelter/contact-admin?type=${type}&pet=demo`);
  expect(hrefs).toContain('/shelter/contact-admin?pet=demo');
  expect(host.textContent).not.toContain('Edit Animal & Photos');
  expect(host.textContent).not.toContain('Archive Animal');
});

it('does not display another shelter animal returned by a stale or incorrect response', async () => {
  mocks.pet.shelter_slug = 'another-shelter'; await mount('shelter');
  expect(host.textContent).toContain('do not have permission');
  expect(host.querySelector('.animal-profile')).toBeNull();
});
