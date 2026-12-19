import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
  fallbackIcon?: React.ReactNode;
  children?: React.ReactNode;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  className = '',
  imgClassName = '',
  fallbackLabel,
  fallbackIcon,
  children,
}) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-slate-200 dark:bg-slate-800 ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover transition-transform duration-300 dark:brightness-90 dark:contrast-[1.03] ${imgClassName}`}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 px-4 text-center text-slate-500 dark:from-[#0e1420] dark:via-[#151e30] dark:to-[#0e1420] dark:text-slate-400"
        >
          {fallbackIcon ?? <ImageOff className="h-6 w-6 opacity-70" aria-hidden="true" />}
          {fallbackLabel && (
            <span className="text-xs font-medium">{fallbackLabel}</span>
          )}
        </div>
      )}
      {children}
    </div>
  );
};
