import { useEffect, useState } from 'react';
import { getImageUrl } from '../lib/db';

export function FrameImage({ imageId, alt, className }: { imageId: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let revoked: string | null = null;
    (async () => {
      const u = await getImageUrl(imageId);
      if (u) {
        revoked = u;
        setUrl(u);
      }
    })();
    return () => {
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [imageId]);

  if (!url) {
    return <div className={`bg-gray-100 flex items-center justify-center text-gray-400 ${className}`}>Loading...</div>;
  }
  return <img src={url} alt={alt} className={className} />;
}
