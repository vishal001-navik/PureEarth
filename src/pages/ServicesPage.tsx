import React, { useMemo, useState } from 'react';
import { Search, Star, Clock, ChevronRight, SlidersHorizontal } from 'lucide-react';
import type { ServiceCategory, ServiceItem } from '../types';
import { formatINR } from '../lib/pricing';

interface ServicesPageProps {
  services: ServiceItem[];
  onOpenService: (service: ServiceItem) => void;
}

const CATEGORIES: ServiceCategory[] = ['All', 'Balcony', 'Terrace', 'Indoor', 'Lawn', 'Vertical', 'Care'];

export const ServicesPage: React.FC<ServicesPageProps> = ({ services, onOpenService }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('All');
  const [sortBy, setSortBy] = useState<'popular' | 'low' | 'high'>('popular');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services
      .filter((s) => s.active)
      .filter((s) => category === 'All' || s.category === category)
      .filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === 'low') return a.price - b.price;
        if (sortBy === 'high') return b.price - a.price;
        return b.bookingsCount - a.bookingsCount;
      });
  }, [services, query, category, sortBy]);

  return (
    <div className="animate-pe-in px-4 pb-28 pt-safe">
      <div className="pt-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2F7D32]">
          Catalog
        </p>
        <h1 className="text-[24px] font-extrabold text-[#0B3D24]">All Garden Services</h1>
      </div>

      {/* Search */}
      <div className="mt-3 flex items-center gap-2 rounded-[18px] border border-[#E5E7DC] bg-white px-3.5 py-2.5 shadow-sm">
        <Search className="h-4.5 w-4.5 text-[#526658]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search balcony, lawn, pruning, indoor..."
          className="flex-1 bg-transparent text-[13.5px] text-[#0B3D24] placeholder:text-[#8B9B8E] focus:outline-none"
        />
      </div>

      {/* Categories */}
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-all ${
              category === cat
                ? 'bg-[#0B3D24] text-white'
                : 'border border-[#E5E7DC] bg-white text-[#435749]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Sort Row */}
      <div className="mt-3 flex items-center justify-between text-[12px]">
        <span className="font-semibold text-[#526658]">{list.length} packages</span>
        <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 border border-[#E5E7DC]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#2F7D32]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'low' | 'high')}
            className="bg-transparent text-[11.5px] font-bold text-[#0B3D24] focus:outline-none"
          >
            <option value="popular">Most Popular</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Cards */}
      <div className="mt-3 space-y-3">
        {list.length === 0 ? (
          <div className="pe-card rounded-[22px] p-8 text-center">
            <p className="text-[14px] font-bold text-[#0B3D24]">No matching services found</p>
            <p className="mt-1 text-[12px] text-[#526658]">Try another keyword or clear filters.</p>
          </div>
        ) : (
          list.map((srv) => (
            <button
              key={srv.id}
              type="button"
              onClick={() => onOpenService(srv)}
              className="pe-card flex w-full items-center gap-3 overflow-hidden rounded-[22px] p-2.5 text-left transition-transform active:scale-[0.985]"
            >
              <img
                src={srv.image}
                alt={srv.title}
                className="h-24 w-24 shrink-0 rounded-[16px] object-cover bg-[#E7ECE2]"
              />
              <div className="min-w-0 flex-1 pr-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#E7F3DB] px-2 py-0.5 text-[10px] font-bold text-[#0B3D24]">
                    {srv.category}
                  </span>
                  <span className="flex items-center gap-0.5 text-[11px] font-bold text-[#0B3D24]">
                    <Star className="h-3 w-3 fill-[#2F7D32] text-[#2F7D32]" />
                    {srv.rating.toFixed(1)}
                  </span>
                </div>
                <h3 className="mt-1 truncate text-[14.5px] font-extrabold text-[#0B3D24]">
                  {srv.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] text-[#526658]">{srv.subtitle}</p>
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <span className="tabular text-[15px] font-extrabold text-[#2F7D32]">
                      {formatINR(srv.price)}
                    </span>
                    <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10.5px] text-[#526658]">
                      <Clock className="h-3 w-3" />
                      {srv.duration}
                    </span>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B3D24] text-white">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
