import { Users } from 'lucide-react';
import type { CoPassengerSummary } from '../types/ride.types';

interface CoPassengerSummaryCardProps {
  summary?: CoPassengerSummary;
}

export default function CoPassengerSummaryCard({
  summary,
}: CoPassengerSummaryCardProps) {
  const total = summary?.totalBooked ?? 0;

  return (
    <section className="space-y-3 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252e3e] pb-3">
        <div>
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
            <Users size={13} className="text-[#36e0c0]" />
            Co-Passengers on This Ride
          </h2>
          <p className="text-[10px] text-[#929bad]">
            Anonymized gender breakdown of confirmed seats for passenger safety.
          </p>
        </div>

        {total > 0 && (
          <span className="rounded-full border border-[#8b78ff]/30 bg-[#8b78ff]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#b6a8ff]">
            {total} seat{total === 1 ? '' : 's'} booked
          </span>
        )}
      </div>

      {summary && total > 0 ? (
        <div className="flex flex-wrap gap-2 text-xs">
          {summary.female > 0 && (
            <span className="rounded-xl border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-3 py-1.5 font-semibold text-[#36e0c0]">
              {summary.female} {summary.female === 1 ? 'Woman' : 'Women'}
            </span>
          )}
          {summary.male > 0 && (
            <span className="rounded-xl border border-[#8b78ff]/25 bg-[#8b78ff]/10 px-3 py-1.5 font-semibold text-[#c4b5fd]">
              {summary.male} {summary.male === 1 ? 'Man' : 'Men'}
            </span>
          )}
          {summary.other > 0 && (
            <span className="rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-1.5 font-semibold text-[#c7cddd]">
              {summary.other} Other
            </span>
          )}
        </div>
      ) : (
        <p className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs text-[#929bad]">
          No confirmed co-passengers yet. You could be the first to join!
        </p>
      )}
    </section>
  );
}
