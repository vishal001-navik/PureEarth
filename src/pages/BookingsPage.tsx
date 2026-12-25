import React, { useState } from 'react';
import {
  MapPin,
  Calendar,
  Phone,
  CheckCircle2,
  Star,
  Clock,
  Receipt,
  Sparkles,
} from 'lucide-react';
import type { AppTab, Booking } from '../types';
import { bookingStatusLabel, formatINR } from '../lib/pricing';

interface BookingsPageProps {
  bookings: Booking[];
  onRateBooking: (bookingId: string, rating: number, review: string) => void;
  onNavigate: (tab: AppTab) => void;
}

const FLOW: Booking['status'][] = ['pending', 'assigned', 'on_the_way', 'in_progress', 'completed'];

export const BookingsPage: React.FC<BookingsPageProps> = ({
  bookings,
  onRateBooking,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [ratingId, setRatingId] = useState<string | null>(null);
  const [ratingVal, setRatingVal] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const visible = bookings.filter((b) => {
    if (filter === 'active') return b.status !== 'completed' && b.status !== 'cancelled';
    if (filter === 'completed') return b.status === 'completed';
    return true;
  });

  return (
    <div className="animate-pe-in px-4 pb-28 pt-safe">
      <div className="pt-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2F7D32]">
          Orders
        </p>
        <h1 className="text-[24px] font-extrabold text-[#0B3D24]">My Bookings</h1>
      </div>

      {/* Filter Pills */}
      <div className="mt-3 flex gap-2">
        {[
          { id: 'all', label: `All (${bookings.length})` },
          {
            id: 'active',
            label: `Active (${bookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').length})`,
          },
          {
            id: 'completed',
            label: `Done (${bookings.filter((b) => b.status === 'completed').length})`,
          },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id as 'all' | 'active' | 'completed')}
            className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold ${
              filter === f.id
                ? 'bg-[#0B3D24] text-white'
                : 'border border-[#E5E7DC] bg-white text-[#435749]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Booking Cards */}
      <div className="mt-4 space-y-3.5">
        {visible.length === 0 ? (
          <div className="pe-card rounded-[24px] p-8 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#2F7D32]" />
            <p className="mt-2 text-[15px] font-extrabold text-[#0B3D24]">No bookings here yet</p>
            <p className="mt-1 text-[12px] text-[#526658]">
              Book your first balcony or indoor styling visit in under a minute.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="mt-4 rounded-full bg-[#0B3D24] px-5 py-2.5 text-[13px] font-bold text-white"
            >
              Browse Services
            </button>
          </div>
        ) : (
          visible.map((b) => {
            const stepIndex = FLOW.indexOf(b.status);
            return (
              <div key={b.id} className="pe-card overflow-hidden rounded-[24px] p-4">
                <div className="flex items-start gap-3">
                  <img
                    src={b.serviceImage}
                    alt={b.serviceTitle}
                    className="h-16 w-16 shrink-0 rounded-[14px] object-cover bg-[#E7ECE2]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-[#526658]">{b.id}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          b.status === 'completed'
                            ? 'bg-[#E7F3DB] text-[#0B3D24]'
                            : b.status === 'cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#FDE2CF] text-[#8A3D17]'
                        }`}
                      >
                        {bookingStatusLabel(b.status)}
                      </span>
                    </div>
                    <h3 className="mt-0.5 truncate text-[14.5px] font-extrabold text-[#0B3D24]">
                      {b.serviceTitle}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-medium text-[#526658]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[#2F7D32]" />
                        {b.scheduledDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#2F7D32]" />
                        {b.timeSlot}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Timeline */}
                {b.status !== 'cancelled' && (
                  <div className="mt-3.5 grid grid-cols-5 gap-1">
                    {FLOW.map((st, idx) => (
                      <div key={st} className="flex flex-col items-center gap-1">
                        <div
                          className={`h-1.5 w-full rounded-full ${
                            idx <= stepIndex ? 'bg-[#2F7D32]' : 'bg-[#E2E8DA]'
                          }`}
                        />
                        <span className="text-[9px] font-semibold text-[#526658] capitalize">
                          {st === 'on_the_way' ? 'Way' : st === 'in_progress' ? 'Work' : st}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Address */}
                <div className="mt-3 rounded-[16px] bg-[#F7F6F0] px-3 py-2 text-[11.5px] text-[#354B3C]">
                  <div className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2F7D32]" />
                    <span>
                      {b.address.flatNo}, {b.address.street}, {b.address.city} – {b.address.pincode}
                    </span>
                  </div>
                </div>

                {/* Assigned Gardener */}
                {b.assignedGardenerName && (
                  <div className="mt-2.5 flex items-center justify-between rounded-[16px] bg-[#E7F3DB] px-3 py-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-[#2F7D32]">
                        Assigned Gardener
                      </p>
                      <p className="text-[12.5px] font-extrabold text-[#0B3D24]">
                        {b.assignedGardenerName}
                      </p>
                    </div>
                    {b.assignedGardenerPhone && (
                      <a
                        href={`tel:${b.assignedGardenerPhone}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0B3D24] px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        <Phone className="h-3 w-3" />
                        Call
                      </a>
                    )}
                  </div>
                )}

                {/* Receipt Bar */}
                <div className="mt-3 flex items-center justify-between border-t border-[#E5E7DC] pt-2.5 text-[12px]">
                  <div className="flex items-center gap-1.5 text-[#526658]">
                    <Receipt className="h-3.5 w-3.5 text-[#2F7D32]" />
                    <span className="uppercase font-bold text-[10.5px]">{b.paymentMethod}</span>
                    <span>·</span>
                    <span
                      className={`font-bold ${
                        b.paymentStatus === 'paid' ? 'text-[#2F7D32]' : 'text-[#8A3D17]'
                      }`}
                    >
                      {b.paymentStatus === 'paid'
                        ? b.paymentMode === 'test'
                          ? 'Paid (Test)'
                          : 'Paid'
                        : b.paymentStatus === 'cod_due'
                          ? 'Pay on Visit'
                          : 'Pending'}
                    </span>
                  </div>
                  <span className="tabular text-[14.5px] font-extrabold text-[#0B3D24]">
                    {formatINR(b.totalPrice)}
                  </span>
                </div>

                {/* Rating CTA */}
                {b.status === 'completed' && !b.rating && (
                  <div className="mt-3">
                    {ratingId === b.id ? (
                      <div className="space-y-2 rounded-[16px] bg-[#F7F6F0] p-3">
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRatingVal(star)}
                              className="p-0.5"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= ratingVal
                                    ? 'fill-[#2F7D32] text-[#2F7D32]'
                                    : 'text-[#B8C4B6]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={reviewText}
                          onChange={(e) => setReviewText(e.target.value)}
                          placeholder="Share feedback on the gardener's work..."
                          className="w-full rounded-[12px] border border-[#DCE3D4] bg-white px-3 py-2 text-[12px]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onRateBooking(b.id, ratingVal, reviewText);
                              setRatingId(null);
                              setReviewText('');
                            }}
                            className="flex-1 rounded-full bg-[#0B3D24] py-2 text-[12px] font-bold text-white"
                          >
                            Submit Rating
                          </button>
                          <button
                            type="button"
                            onClick={() => setRatingId(null)}
                            className="rounded-full border border-[#DCE3D4] px-4 py-2 text-[12px] font-semibold text-[#526658]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRatingId(b.id)}
                        className="w-full rounded-full border border-[#2F7D32] py-2 text-[12px] font-bold text-[#2F7D32]"
                      >
                        Rate Visit & Gardener
                      </button>
                    )}
                  </div>
                )}

                {b.rating && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#2F7D32]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Rated {b.rating}/5</span>
                    {b.review && <span className="truncate text-[#526658]">· “{b.review}”</span>}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
