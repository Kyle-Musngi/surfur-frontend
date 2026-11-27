const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${API_BASE_URL}${trimmed}`;
  }
  return `${API_BASE_URL}/${trimmed}`;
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
