export const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'heic', 'heif', 'avif', 'ico'];
export const IMAGE_ACCEPT = IMAGE_EXTENSIONS.map(ext => `.${ext}`).join(',');
export const IMAGE_FORMAT_LABEL = 'JPG, JPEG, JFIF, PNG, WebP, GIF, BMP, TIFF, HEIC, HEIF, AVIF, ICO';
export function isSupportedImage(file: File) {
  return IMAGE_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() || '');
}
export function needsImageConversion(file: File) {
  return ['heic', 'heif', 'tif', 'tiff', 'bmp', 'ico'].includes(file.name.split('.').pop()?.toLowerCase() || '');
}
