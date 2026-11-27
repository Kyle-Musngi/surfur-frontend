import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminAnimalForm } from '../src/pages/Admin/AnimalForm/AdminAnimalForm';

const mocks = vi.hoisted(() => ({
  createAnimal: vi.fn(), updateAnimal: vi.fn(),
  shelters: { results: [
    { id: 'eligible', name: 'Demo Shelter', is_active: true, verification_status: 'verified' },
    { id: 'suspended', name: 'Suspended Shelter', is_active: true, verification_status: 'suspended' },
  ] },
  existing: { shelter_id: 'eligible', name: 'Existing demo', description: 'Existing description',
    adoption_status: 'adopted', is_published: true, images: [{ id: 1, image_url: '/demo.jpg', is_primary: true }] },
}));
vi.mock('../src/services/adminService', () => ({ adminService: mocks }));
vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey, enabled }: { queryKey: string[]; enabled?: boolean }) => ({
    data: queryKey[0] === 'admin-eligible-shelters' ? mocks.shelters : enabled ? mocks.existing : undefined,
    isLoading: false,
  }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  mocks.createAnimal.mockReset(); mocks.updateAnimal.mockReset();
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:demo'), revokeObjectURL: vi.fn() }));
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
async function mount(mode: 'create' | 'edit', query = '') {
  await act(async () => root.render(
    <MemoryRouter initialEntries={[mode === 'edit' ? '/admin/animals/demo/edit' : `/admin/animals/add${query}`]}>
      <Routes>
        <Route path="/admin/animals/add" element={<AdminAnimalForm mode="create" />} />
        <Route path="/admin/animals/:id/edit" element={<AdminAnimalForm mode="edit" />} />
        <Route path="/admin/animals" element={<div>Animal Management destination</div>} />
      </Routes>
    </MemoryRouter>
  ));
}
async function submit() {
  await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
}

it('preserves messaging prefill, eligible shelter and photo upload in the reorganized create form', async () => {
  const prefill = encodeURIComponent(JSON.stringify({ name: 'Demo animal', description: 'Demo description', personality: 'Friendly' }));
  await mount('create', `?shelter=eligible&prefill=${prefill}`);
  expect(host.querySelector('form')!.classList.contains('max-w-3xl')).toBe(false);
  expect(host.querySelectorAll('.animal-form-section').length).toBe(5);
  expect(host.querySelector<HTMLSelectElement>('section[aria-label="Assigned Shelter"] select')!.value).toBe('eligible');
  expect(host.querySelector('option[value="suspended"]')).toBeNull();
  expect(host.querySelector<HTMLInputElement>('.animal-form-basic input')!.value).toBe('Demo animal');
  const file = new File(['synthetic'], 'demo.png', { type: 'image/png' });
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  expect(host.querySelectorAll('.animal-upload-card')).toHaveLength(1);
  await submit();
  const payload = mocks.createAnimal.mock.calls[0][0] as FormData;
  expect(payload.get('shelter')).toBe('eligible');
  expect(payload.get('name')).toBe('Demo animal');
  expect(payload.get('personality')).toBe('Friendly');
  expect(payload.getAll('uploaded_images')).toHaveLength(1);
  expect(mocks.updateAnimal).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Animal Management destination');
});

it('preserves edit submission, existing photographs and adopted status restriction', async () => {
  await mount('edit');
  expect(host.querySelector<HTMLSelectElement>('.animal-form-basic select:last-child')).not.toBeNull();
  const availability = [...host.querySelectorAll<HTMLSelectElement>('select')].find(select => select.value === 'adopted')!;
  expect(availability.disabled).toBe(true);
  expect(host.querySelectorAll('.animal-upload-card')).toHaveLength(1);
  await submit();
  expect(mocks.updateAnimal.mock.calls[0][0]).toBe('demo');
  expect((mocks.updateAnimal.mock.calls[0][1] as FormData).get('name')).toBe('Existing demo');
  expect(mocks.createAnimal).not.toHaveBeenCalled();
});

it('retains required shelter and photograph checks', async () => {
  await mount('create');
  await submit();
  expect(host.textContent).toContain('Please select an Assigned Shelter');
  const select = host.querySelector<HTMLSelectElement>('section[aria-label="Assigned Shelter"] select')!;
  await act(async () => { select.value = 'eligible'; select.dispatchEvent(new Event('change', { bubbles: true })); });
  await submit();
  expect(host.textContent).toContain('Please upload at least one primary photograph');
  expect(mocks.createAnimal).not.toHaveBeenCalled();
});
