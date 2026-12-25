import React from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  centerTop: string;
  centerBottom?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  size = 86,
  strokeWidth = 9,
  color = '#2F7D32',
  trackColor = '#E6EBDF',
  centerTop,
  centerBottom,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="tabular text-[15px] font-extrabold text-[#0B3D24]">{centerTop}</span>
        {centerBottom && (
          <span className="text-[9.5px] font-semibold text-[#526658] mt-0.5">{centerBottom}</span>
        )}
      </div>
    </div>
  );
};
