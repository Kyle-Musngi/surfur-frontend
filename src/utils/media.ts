const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/images/') || trimmed === '/surfur-logo.jpeg') return trimmed;
  if (trimmed.startsWith('blob:')) return trimmed;
  if (trimmed.includes('\\')) return null;
  try {
    const base = new URL(API_BASE_URL);
    const parsed = new URL(trimmed, `${base.origin}/`);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    const localBase = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
    if (local && !localBase) {
      if (!parsed.pathname.startsWith('/media/')) return null;
      return `${base.origin}${parsed.pathname}${parsed.search}`;
    }
    if (base.protocol === 'https:' && parsed.hostname === base.hostname) parsed.protocol = 'https:';
    return parsed.href;
  } catch { return null; }
}

export function getPetPrimaryImageUrl(pet: any): string | null {
  if (!pet) return null;
  if (typeof pet.primary_image === 'string') {
    return resolveMediaUrl(pet.primary_image);
  }
  if (pet.primary_image && typeof pet.primary_image === 'object' && pet.primary_image.image_url) {
    return resolveMediaUrl(pet.primary_image.image_url);
  }
  if (Array.isArray(pet.images) && pet.images.length > 0) {
    const primary = pet.images.find((img: any) => img?.is_primary) || pet.images[0];
    if (primary?.image_url) {
      return resolveMediaUrl(primary.image_url);
    }
  }
  return null;
}
