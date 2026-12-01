import React, { useState } from 'react';

interface PortalImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackText?: string;
  fallbackClassName?: string;
}

export const PortalImage: React.FC<PortalImageProps> = ({
  src,
  alt,
  className = '',
  fallbackIcon = 'image',
  fallbackText,
  fallbackClassName = 'bg-surface-container text-primary-container',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center ${fallbackClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackText ? (
          <span className="font-bold text-xs tracking-tight">{fallbackText}</span>
        ) : (
          <span className="material-symbols-outlined text-[20px]">{fallbackIcon}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
