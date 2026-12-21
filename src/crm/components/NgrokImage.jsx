import React, { useState, useEffect } from 'react';
import axios from 'axios';

const blobUrlCache = new Map();
const inflightCache = new Map();

function needsNgrokHeader(url) {
  return Boolean(url) && /ngrok(-free)?\.(dev|app|io)/i.test(url);
}

/**
 * Fetches an image URL through axios with `ngrok-skip-browser-warning: true`
 * so ngrok returns the actual image bytes instead of its HTML warning page.
 */
export async function fetchProtectedImageUrl(url) {
  if (!url) return null;
  if (!needsNgrokHeader(url)) return url;
  if (blobUrlCache.has(url)) return blobUrlCache.get(url);
  if (inflightCache.has(url)) return inflightCache.get(url);

  const promise = axios
    .get(url, {
      responseType: 'blob',
      timeout: 20000,
      headers: {
        'ngrok-skip-browser-warning': 'true',
      },
    })
    .then((res) => {
      const contentType = res.headers?.['content-type'] || res.data?.type || '';
      if (contentType.includes('text/html')) {
        throw new Error('Server returned HTML instead of an image');
      }
      const objectUrl = URL.createObjectURL(res.data);
      blobUrlCache.set(url, objectUrl);
      inflightCache.delete(url);
      return objectUrl;
    })
    .catch((err) => {
      inflightCache.delete(url);
      throw err;
    });

  inflightCache.set(url, promise);
  return promise;
}

export async function openProtectedMedia(url) {
  if (!url) return;
  try {
    const resolved = await fetchProtectedImageUrl(url);
    window.open(resolved, '_blank', 'noopener,noreferrer');
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export default function NgrokImage({
  src,
  alt = '',
  className = 'crm-thumb',
  style,
  fallbackText = 'K',
}) {
  const [resolvedSrc, setResolvedSrc] = useState(() =>
    src && !needsNgrokHeader(src) ? src : blobUrlCache.get(src) || null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (!src) {
      setResolvedSrc(null);
      return;
    }
    if (!needsNgrokHeader(src)) {
      setResolvedSrc(src);
      return;
    }
    if (blobUrlCache.has(src)) {
      setResolvedSrc(blobUrlCache.get(src));
      return;
    }

    fetchProtectedImageUrl(src)
      .then((url) => {
        if (active) setResolvedSrc(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [src]);

  if (!src || failed || !resolvedSrc) {
    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          color: '#64748b',
          background: '#f1f5f9',
          ...style,
        }}
        aria-label={alt}
      >
        {(fallbackText || alt || 'K')[0].toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}
