import React from 'react';
import { Home, Leaf, CalendarCheck2, Users, ShieldCheck } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
  pendingBookingsCount: number;
  pendingGardenersCount: number;
}

const ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'services', label: 'Services', icon: Leaf },
  { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
  { id: 'partner', label: 'Partner', icon: Users },
  { id: 'admin', label: 'Admin', icon: ShieldCheck },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  active,
  onChange,
  pendingBookingsCount,
  pendingGardenersCount,
}) => {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-safe">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto pe-nav-shadow flex w-full max-w-[416px] items-center justify-between rounded-[28px] bg-[#0B3D24] px-2 py-2"
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const badgeCount =
            item.id === 'bookings'
              ? pendingBookingsCount
              : item.id === 'admin'
                ? pendingGardenersCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center rounded-[20px] px-1 py-1.5 transition-all duration-200 active:scale-95 ${
                isActive ? 'bg-[#F7F6F0] text-[#0B3D24]' : 'text-[#DCE8D8]/85 hover:text-white'
              }`}
            >
              <div className="relative">
                <Icon className="h-[19px] w-[19px]" />
                {badgeCount > 0 && !isActive && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#AED582] px-1 text-[9.5px] font-extrabold text-[#0B3D24]">
                    {badgeCount}
                  </span>
                )}
              </div>
              <span className={`mt-0.5 text-[10.5px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
