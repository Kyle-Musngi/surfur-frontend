import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SafeImage, IMAGE_PLACEHOLDER } from '../src/components/SafeImage/SafeImage';
import { AnimalImageGallery } from '../src/components/AnimalProfile/AnimalProfile';
import { AnimalImageUpload } from '../src/components/AnimalImageUpload/AnimalImageUpload';
import { IMAGE_EXTENSIONS, isSupportedImage } from '../src/utils/imageUploads';

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:demo'), revokeObjectURL: vi.fn() }));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

it('falls back once, handles a missing placeholder, and recovers for a changed source', async () => {
  await act(async () => root.render(<SafeImage src="/media/missing.jpg" alt="Shani" />));
  await act(async () => host.querySelector('img')!.dispatchEvent(new Event('error')));
  expect(host.querySelector('img')!.getAttribute('src')).toBe(IMAGE_PLACEHOLDER);
  expect(host.querySelector('img')!.alt).toContain('unavailable');
  await act(async () => host.querySelector('img')!.dispatchEvent(new Event('error')));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('[role=img]')).not.toBeNull();
  await act(async () => root.render(<SafeImage src="/media/replacement.jpg" alt="Shani" />));
  expect(host.querySelector('img')!.src).toContain('/media/replacement.jpg');
});

it('keeps the primary first, selects thumbnails, wraps arrows and opens/closes full size', async () => {
  const pet = { id: '1', name: 'Demo', primary_image: '/media/primary.jpg', images: [
    { image_url: '/media/second.jpg' }, { image_url: '/media/primary.jpg', is_primary: true },
  ] };
  await act(async () => root.render(<AnimalImageGallery pet={pet} />));
  const main = () => host.querySelector<HTMLImageElement>('.animal-gallery__main img')!;
  expect(main().src).toContain('/media/primary.jpg');
  expect(host.querySelectorAll('.animal-gallery__thumbnails button')).toHaveLength(2);
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Select photograph 2"]')!.click());
  expect(main().src).toContain('/media/second.jpg');
  await act(async () => host.querySelector('section')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
  expect(main().src).toContain('/media/primary.jpg');
  const dialog = host.querySelector('dialog')!;
  dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
  dialog.close = vi.fn(() => dialog.removeAttribute('open'));
  await act(async () => host.querySelector<HTMLButtonElement>('.animal-gallery__main')!.click());
  expect(dialog.open).toBe(true);
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Close photograph preview"]')!.click());
  expect(dialog.open).toBe(false);
});

it('renders a neutral empty gallery without claiming a photograph exists', async () => {
  await act(async () => root.render(<AnimalImageGallery pet={{ name: 'Demo', images: [] }} />));
  expect(host.querySelector<HTMLButtonElement>('.animal-gallery__main')!.disabled).toBe(true);
  expect(host.textContent).toContain('No photograph provided');
  expect(host.querySelector('img')!.getAttribute('src')).toBe(IMAGE_PLACEHOLDER);
});

it.each(IMAGE_EXTENSIONS)('accepts selection candidates with lower/upper %s extension and empty MIME', ext => {
  expect(isSupportedImage(new File(['encoded by server test'], `photo.${ext}`))).toBe(true);
  expect(isSupportedImage(new File(['encoded by server test'], `photo.${ext.toUpperCase()}`))).toBe(true);
});

it('accepts HEIC drop, rejects SVG and over-limit batches, and shows conversion status', async () => {
  const add = vi.fn(), error = vi.fn();
  const props = { existingImages: [], newFiles: [], removedExistingIds: [], primarySelection: null,
    onAddFiles: add, onRemoveNewFile: vi.fn(), onToggleRemoveExisting: vi.fn(), onSelectPrimary: vi.fn(), onError: error };
  await act(async () => root.render(<AnimalImageUpload {...props} />));
  const drop = async (files: File[]) => {
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files } });
    await act(async () => host.querySelector('.animal-upload-zone')!.dispatchEvent(event));
  };
  const heic = new File(['test'], 'phone.HEIC');
  await drop([heic]); expect(add).toHaveBeenCalledTimes(1);
  expect(host.querySelector('input')!.accept).toContain('.heic');
  await drop([new File(['svg'], 'bad.svg')]); expect(add).toHaveBeenCalledTimes(1);
  expect(error.mock.lastCall![0]).toContain('Unsupported');
  await drop(Array(6).fill(heic)); expect(error.mock.lastCall![0]).toContain('at most 5');
  await act(async () => root.render(<AnimalImageUpload {...props} newFiles={[{ file: heic, previewUrl: 'blob:demo' }]} />));
  expect(host.querySelector('[role=status]')!.textContent).toContain('after upload and conversion');
});

it('resolves production media safely and keeps primary selection consistent', async () => {
  vi.stubEnv('VITE_API_BASE_URL', 'https://surfur-backend.onrender.com');
  vi.resetModules();
  const { resolveMediaUrl, getPetPrimaryImageUrl } = await import('../src/utils/media');
  expect(resolveMediaUrl('http://localhost:8000/media/pets/a.jpg')).toBe('https://surfur-backend.onrender.com/media/pets/a.jpg');
  expect(resolveMediaUrl('https://surfur-backend.onrender.com/media/a.jpg')).toBe('https://surfur-backend.onrender.com/media/a.jpg');
  expect(resolveMediaUrl('/media/pets/photo.jpg')).toBe('https://surfur-backend.onrender.com/media/pets/photo.jpg');
  expect(resolveMediaUrl('https://images.example.org/render?id=42&fmt=webp#hero')).toBe('https://images.example.org/render?id=42&fmt=webp#hero');
  expect(resolveMediaUrl('https://cdn.example.org/my%20shelter%20photo.png?token=abc')).toBe('https://cdn.example.org/my%20shelter%20photo.png?token=abc');
  expect(resolveMediaUrl('blob:https://surfur-frontend.vercel.app/temp-preview')).toBe('blob:https://surfur-frontend.vercel.app/temp-preview');
  for (const bad of ['javascript:alert(1)', 'data:image/svg+xml,evil', 'C:\\Users\\private.jpg', 'http://localhost:8000/private.jpg']) expect(resolveMediaUrl(bad)).toBeNull();
  expect(resolveMediaUrl(IMAGE_PLACEHOLDER)).toBe(IMAGE_PLACEHOLDER);
  expect(getPetPrimaryImageUrl({ images: [{ image_url: '/media/a.jpg' }, { is_primary: true, image_url: '/media/b.jpg' }] })).toBe('https://surfur-backend.onrender.com/media/b.jpg');
  vi.unstubAllEnvs(); vi.resetModules();
});

it('disables full-size preview and indicates unavailability when a stored gallery image fails to load', async () => {
  await act(async () => root.render(<AnimalImageGallery pet={{ id: '1', name: 'Shani', primary_image: '/media/pets/missing.jpg', images: [{ image_url: '/media/pets/missing.jpg', is_primary: true }] }} />));
  await act(async () => host.querySelector('.animal-gallery__main img')!.dispatchEvent(new Event('error')));
  expect(host.querySelector<HTMLButtonElement>('.animal-gallery__main')!.disabled).toBe(true);
  expect(host.querySelector('.animal-gallery__expand')).toBeNull();
  expect(host.textContent).toContain('Photograph unavailable (1 stored record)');
});
