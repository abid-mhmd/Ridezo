import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  Pause,
  Play,
  Plus,
  Pencil,
  Repeat,
  Search,
  XCircle,
} from 'lucide-react';

import EmptyState from '../../../components/EmptyState';
import LoadingState from '../../../components/LoadingState';
import Pagination from '../../../components/layout/Pagination';
import ConfirmModal from '../../rides/components/ConfirmModal';
import {
  getMyRecurringRides,
  getRecurringRideDetails,
  updateRecurringRideStatus,
} from '../api/recurring-ride.api';
import ScheduleCardActivity from '../components/ScheduleCardActivity';
import {
  formatTime12h,
  RECURRING_STATUS_STYLES,
  WEEKDAYS,
} from '../constants/recurring-ride.constants';
import type {
  RecurringRide,
  RecurringRideDetails,
  RecurringRideStatus,
} from '../types/recurring-ride.types';

const STATUS_TABS: { label: string; value: RecurringRideStatus | '' }[] = [
  { label: 'All Schedules', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function RecurringRidesPage() {
  const navigate = useNavigate();

  const [schedules, setSchedules] = useState<RecurringRide[]>([]);
  const [detailsById, setDetailsById] = useState<
    Record<
      string,
      Pick<RecurringRideDetails, 'subscriptions' | 'upcomingRides'>
    >
  >({});
  const [statusFilter, setStatusFilter] = useState<RecurringRideStatus | ''>(
    '',
  );
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<RecurringRide | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSchedules() {
      setLoading(true);
      setError('');
      try {
        const res = await getMyRecurringRides({
          page,
          limit: 10,
          status: statusFilter,
          search: appliedSearch,
        });
        if (!active) return;

        setSchedules(res.schedules);
        setTotalPages(Math.max(1, res.pagination.totalPages));

        // Load subscribers & upcoming rides for each visible schedule
        const detailResults = await Promise.allSettled(
          res.schedules.map((s) => getRecurringRideDetails(s.id)),
        );
        if (!active) return;

        const nextMap: Record<
          string,
          Pick<RecurringRideDetails, 'subscriptions' | 'upcomingRides'>
        > = {};
        detailResults.forEach((result, idx) => {
          if (result.status === 'fulfilled') {
            nextMap[res.schedules[idx].id] = {
              subscriptions: result.value.subscriptions,
              upcomingRides: result.value.upcomingRides,
            };
          }
        });
        setDetailsById(nextMap);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load recurring schedules.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSchedules();
    return () => {
      active = false;
    };
  }, [page, statusFilter, appliedSearch]);

  async function handleTogglePause(schedule: RecurringRide) {
    const nextStatus: RecurringRideStatus =
      schedule.status === 'active' ? 'paused' : 'active';
    setActionId(schedule.id);
    setError('');
    try {
      const updated = await updateRecurringRideStatus(schedule.id, {
        status: nextStatus,
      });
      setSchedules((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to update schedule status.',
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setActionId(cancelTarget.id);
    setError('');
    try {
      const updated = await updateRecurringRideStatus(cancelTarget.id, {
        status: 'cancelled',
        cancelFutureRides: true,
      });
      setSchedules((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setCancelTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to cancel schedule.',
      );
    } finally {
      setActionId(null);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white">Recurring Rides</h1>
            <span className="rounded-full border border-[#8b78ff]/40 bg-[#8b78ff]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#b9abff]">
              Schedule Engine
            </span>
          </div>
          <p className="mt-1 text-sm text-[#929bad]">
            Set up regular journeys once and manage upcoming rides generated
            from your schedule.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/rides/create?mode=recurring')}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#d96bff] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          <Plus size={16} />
          Create Recurring Ride
        </button>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl border border-[#8b78ff]/25 bg-[#8b78ff]/5 p-4 text-xs text-[#c7cddd]">
        <div className="flex items-start gap-2.5">
          <Repeat size={16} className="mt-0.5 shrink-0 text-[#a999ff]" />
          <p>
            <strong className="text-white">
              Schedule Template Architecture:
            </strong>{' '}
            Recurring schedules automatically generate individual bookable rides
            7 days ahead. Pausing stops new rides without touching past trips.
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === tab.value
                  ? 'border-[#8b78ff] bg-[#8b78ff]/15 text-white'
                  : 'border-[#252e3e] bg-[#131823] text-[#929bad] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#738099]"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search route or city..."
            className="w-full rounded-xl border border-[#252e3e] bg-[#131823] py-2 pr-3 pl-9 text-xs text-white placeholder-[#738099] outline-none focus:border-[#8b78ff]"
          />
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <LoadingState message="Loading recurring schedules..." />
      ) : schedules.length === 0 ? (
        <EmptyState
          title="No recurring schedules yet"
          description="Create a recurring ride to automatically publish your regular commute."
        />
      ) : (
        <div className="space-y-4">
          {schedules.map((schedule) => {
            const badge = RECURRING_STATUS_STYLES[schedule.status];
            const isBusy = actionId === schedule.id;
            const activity = detailsById[schedule.id];
            const subs = activity?.subscriptions ?? [];
            const upcoming = activity?.upcomingRides ?? [];
            const pendingCount = subs.filter(
              (s) => s.status === 'pending',
            ).length;

            return (
              <div
                key={schedule.id}
                className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5 transition hover:border-[#344056]"
              >
                {/* Top bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202838] pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-[#1d2433] px-2.5 py-1 font-mono text-[11px] text-[#929bad]">
                      SCH-{schedule.id.slice(-5).toUpperCase()}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                    >
                      {badge.label}
                    </span>

                    {pendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/recurring-rides/${schedule.id}`)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/25"
                      >
                        <AlertCircle size={12} />
                        {pendingCount} Pending Request
                        {pendingCount === 1 ? '' : 's'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/recurring-rides/${schedule.id}`)
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#30394b] bg-[#161b27] px-3 py-1.5 text-xs font-medium text-[#d4d9e8] transition hover:text-white"
                    >
                      <Eye size={13} />
                      View Schedule
                    </button>

                    {schedule.status !== 'cancelled' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleTogglePause(schedule)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#30394b] bg-[#161b27] px-3 py-1.5 text-xs font-medium text-[#d4d9e8] transition hover:text-white disabled:opacity-50"
                        >
                          {schedule.status === 'active' ? (
                            <>
                              <Pause size={13} />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play size={13} />
                              Resume
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setCancelTarget(schedule)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <XCircle size={13} />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/recurring-rides/${schedule.id}/edit`)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#30394b] bg-[#161b27] px-3 py-1.5 text-xs font-medium text-[#d4d9e8] transition hover:text-white"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="space-y-3 md:col-span-2">
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const isActiveDay = schedule.daysOfWeek.includes(
                          day.value,
                        );
                        return (
                          <span
                            key={day.value}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                              isActiveDay
                                ? 'bg-[#8b78ff]/20 text-[#d4cbff] ring-1 ring-[#8b78ff]/40'
                                : 'bg-[#1a2030] text-[#5e6880]'
                            }`}
                          >
                            {day.short}
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-lg font-bold text-white">
                      <span>{schedule.origin.name}</span>
                      <ArrowRight size={16} className="text-[#8b78ff]" />
                      <span>{schedule.destination.name}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#929bad]">
                      <span className="inline-flex items-center gap-1.5 text-[#c7cddd]">
                        <Clock size={13} className="text-[#36e0c0]" />
                        Departs {formatTime12h(schedule.departureTime)} IST
                      </span>
                      {schedule.stops.length > 0 && (
                        <span>
                          {schedule.stops.length} intermediate stop(s)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right summary box */}
                  <div className="rounded-xl border border-[#222b3b] bg-[#0f141e] p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#929bad]">Fare / Seat</span>
                      <span className="text-sm font-bold text-[#36e0c0]">
                        ₹{schedule.pricePerSeat}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[#929bad]">Seat Capacity</span>
                      <span className="font-semibold text-white">
                        {schedule.totalSeats} Seats
                      </span>
                    </div>
                    {schedule.vehicle && (
                      <div className="mt-3 border-t border-[#202838] pt-2.5">
                        <p className="font-semibold text-white">
                          {schedule.vehicle.brand} {schedule.vehicle.model} (
                          {schedule.vehicle.year})
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#929bad]">
                          {schedule.vehicle.registrationNumber}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Default Passengers & Upcoming Rides Strip */}
                {activity && (
                  <ScheduleCardActivity
                    scheduleId={schedule.id}
                    subscriptions={subs}
                    upcomingRides={upcoming}
                  />
                )}
              </div>
            );
          })}

          {totalPages > 1 && (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      {/* Cancel confirmation modal */}
      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        title="Cancel Recurring Schedule?"
        message="This will permanently cancel the recurring schedule and cancel any upcoming unstarted rides generated from it."
        confirmLabel="Yes, Cancel Schedule"
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setCancelTarget(null)}
        isLoading={Boolean(actionId)}
      />
    </div>
  );
}
