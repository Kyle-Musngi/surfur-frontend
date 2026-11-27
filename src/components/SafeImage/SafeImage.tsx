import { useState, type ImgHTMLAttributes } from 'react';
import { resolveMediaUrl } from '../../utils/media';

export const IMAGE_PLACEHOLDER = '/images/animal-placeholder.svg';

/** One neutral fallback, never another animal and never an infinite retry chain. */
export function SafeImage({ src, alt = 'Photograph', onError: _onError, onLoad, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failedSource, setFailedSource] = useState<string>();
  const [placeholderFailed, setPlaceholderFailed] = useState(false);
  const [loadedSource, setLoadedSource] = useState<string>();
  const source = !src || failedSource === src ? IMAGE_PLACEHOLDER : resolveMediaUrl(src) || IMAGE_PLACEHOLDER;
  if (source === IMAGE_PLACEHOLDER && placeholderFailed) {
    return <span className={props.className} role="img" aria-label={`${alt}: photograph unavailable`}>Photograph unavailable</span>;
  }
  return <img {...props} src={source} alt={source === IMAGE_PLACEHOLDER ? `${alt}: photograph unavailable` : alt}
    loading={props.loading || 'lazy'} aria-busy={loadedSource !== source}
    style={{ backgroundColor: 'var(--bg-surface-subtle)', ...props.style }}
    onLoad={event => { setLoadedSource(source); onLoad?.(event); }}
    onError={() => source === IMAGE_PLACEHOLDER ? setPlaceholderFailed(true) : setFailedSource(src)} />;
}
