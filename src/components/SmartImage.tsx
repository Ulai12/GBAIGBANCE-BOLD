import { useState, useEffect, useMemo, memo } from 'react';
import { Sparkles } from 'lucide-react';
import { buildResponsiveImageSources } from '@/utils/imageOptimizer';
import { getDefaultEventCover } from '@/utils/defaultImages';
import { useDataSaver } from '@/hooks/useDataSaver';

interface SmartImageProps {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  fallbackSrc?: string;
  fallbackText?: string;
  fallbackClassName?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  widths?: number[];
  sizes?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
  forceDataSaver?: boolean;
}

// Couverture noire par défaut avec texte en extra ultra bold GBAIGBAINCE
const DEFAULT_FALLBACK = getDefaultEventCover();

// Cache mémoire borné (FIFO) des URLs chargées pour éviter les flashs sans fuite mémoire
const MAX_LOADED_IMAGE_CACHE = 300;
const LOADED_IMAGE_URLS = new Set<string>();

function rememberLoadedImage(url: string) {
  if (LOADED_IMAGE_URLS.has(url)) return;
  if (LOADED_IMAGE_URLS.size >= MAX_LOADED_IMAGE_CACHE) {
    const oldest = LOADED_IMAGE_URLS.values().next().value;
    if (oldest !== undefined) LOADED_IMAGE_URLS.delete(oldest);
  }
  LOADED_IMAGE_URLS.add(url);
}

export const SmartImage = memo(function SmartImage({
  src,
  alt = '',
  className = '',
  fallbackSrc = DEFAULT_FALLBACK,
  fallbackText,
  fallbackClassName = '',
  style,
  draggable,
  widths = [320, 640, 960, 1280],
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  loading = 'lazy',
  fetchPriority = 'auto',
  forceDataSaver,
}: SmartImageProps) {
  const { isDataSaverActive } = useDataSaver();
  const applyDataSaver = forceDataSaver !== undefined ? forceDataSaver : isDataSaverActive;

  const resolvedFallback = useMemo(() => {
    if (fallbackSrc && fallbackSrc !== DEFAULT_FALLBACK) return fallbackSrc;
    if (fallbackText || alt) {
      return getDefaultEventCover(undefined, undefined, fallbackText || alt);
    }
    return DEFAULT_FALLBACK;
  }, [fallbackSrc, fallbackText, alt]);

  const effectiveSrc = (src && src.trim() !== '') ? src : resolvedFallback;
  const [imgSrc, setImgSrc] = useState<string>(effectiveSrc);
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(() => (src ? LOADED_IMAGE_URLS.has(src) : false));

  // Construire les variantes depuis la source réellement affichée : cela permet au fallback
  // de prendre effet après une erreur réseau ou une URL d'image invalide.
  const responsive = useMemo(() => {
    return buildResponsiveImageSources(imgSrc, widths, sizes, applyDataSaver);
  }, [imgSrc, widths, sizes, applyDataSaver]);

  useEffect(() => {
    const nextSrc = (src && src.trim() !== '') ? src : resolvedFallback;
    setImgSrc(nextSrc);
    setErrored(false);
    if (src && LOADED_IMAGE_URLS.has(src)) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, resolvedFallback]);

  const handleError = () => {
    if (imgSrc !== resolvedFallback) {
      setImgSrc(resolvedFallback);
    } else {
      setErrored(true);
    }
  };

  if (errored) {
    return (
      <div
        className={`relative overflow-hidden flex flex-col items-center justify-center bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 p-4 text-center ${
          fallbackClassName || className
        }`}
        style={style}
      >
        <Sparkles className="w-8 h-8 text-[#6600FF]/60 dark:text-[#8B5CF6] mb-2 opacity-60" />
        <span className="text-xs font-semibold tracking-wide text-gray-700 dark:text-zinc-300 line-clamp-2">
          {fallbackText || alt || 'Gbaigbance Event'}
        </span>
      </div>
    );
  }

  return (
    <picture className="contents">
      {responsive.srcSetWebp && (
        <source
          type="image/webp"
          srcSet={responsive.srcSetWebp}
          sizes={sizes}
        />
      )}
      {responsive.srcSetFallback && (
        <source
          type="image/jpeg"
          srcSet={responsive.srcSetFallback}
          sizes={sizes}
        />
      )}
      <img
        src={responsive.src || imgSrc}
        srcSet={responsive.srcSetWebp || undefined}
        sizes={sizes}
        alt={alt}
        className={`${className} ${!loaded ? 'bg-black/[0.04] dark:bg-white/[0.06]' : 'opacity-100'} transition-opacity duration-200`}
        style={style}
        onError={handleError}
        onLoad={() => {
          if (src) rememberLoadedImage(src);
          setLoaded(true);
        }}
        referrerPolicy="no-referrer"
        draggable={draggable}
        loading={loading}
        // @ts-expect-error fetchpriority is standard in modern browsers
        fetchpriority={fetchPriority}
        decoding={loading === 'eager' ? 'auto' : 'async'}
      />
    </picture>
  );
});

