import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 36, className = '' }) => (
  <div
    className={`shrink-0 overflow-hidden rounded-[12px] bg-[#3D8400] shadow-sm ${className}`}
    style={{ width: size, height: size }}
  >
    <img
      src="/brand/pureearth-icon.jpg"
      alt="PureEarth logo"
      className="h-full w-full object-cover"
      loading="eager"
    />
  </div>
);
