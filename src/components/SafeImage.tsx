import { useState } from 'react';
import { Printer } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = 'w-full h-full object-cover' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className="w-full h-full bg-gradient-to-br from-[#14134A]/10 via-slate-100 to-[#2F8FD6]/10 flex flex-col items-center justify-center text-[#14134A]/60 p-4"
        aria-label={alt}
      >
        <Printer className="w-8 h-8 mb-1.5" strokeWidth={1.75} />
        <span className="text-xs font-medium text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
