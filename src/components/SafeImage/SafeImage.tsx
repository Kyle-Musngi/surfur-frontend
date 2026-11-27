import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import { resolveMediaUrl } from '../../utils/media';

export const IMAGE_PLACEHOLDER = '/images/animal-placeholder.svg';

interface SafeImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  onStatusChange?: (status: 'loading' | 'loaded' | 'unavailable') => void;
}

/** One neutral fallback, never another animal and never an infinite retry chain. */
export function SafeImage({
  src,
  alt = 'Photograph',
  onError: _onError,
  onLoad,
  onStatusChange,
  ...props
}: SafeImageProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const [placeholderFailed, setPlaceholderFailed] = useState(false);
  const [loadedSource, setLoadedSource] = useState<string>();
  const resolved = resolveMediaUrl(src);
  const isUnavailable = !src || !resolved || failedSource === src;
  const source = isUnavailable ? IMAGE_PLACEHOLDER : resolved;

  useEffect(() => {
    if (!onStatusChange) return;
    if (isUnavailable) onStatusChange('unavailable');
    else if (loadedSource === source) onStatusChange('loaded');
    else onStatusChange('loading');
  }, [isUnavailable, loadedSource, source, onStatusChange]);

  if (source === IMAGE_PLACEHOLDER && placeholderFailed) {
    return <span className={props.className} role="img" aria-label={`${alt}: photograph unavailable`}>Photograph unavailable</span>;
  }
  const isExternalHttp = source.startsWith('http://') || source.startsWith('https://');
  return <img {...props} src={source} alt={source === IMAGE_PLACEHOLDER ? `${alt}: photograph unavailable` : alt}
    loading={props.loading || 'lazy'} aria-busy={loadedSource !== source}
    referrerPolicy={props.referrerPolicy ?? (isExternalHttp ? 'no-referrer' : undefined)}
    style={{ backgroundColor: 'var(--bg-surface-subtle)', ...props.style }}
    onLoad={event => { setLoadedSource(source); onLoad?.(event); }}
    onError={() => source === IMAGE_PLACEHOLDER ? setPlaceholderFailed(true) : setFailedSource(src)} />;
}
