import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CarFront,
  Clock,
  Eye,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react';

import EmptyState from '../../../components/EmptyState';
import LoadingState from '../../../components/LoadingState';
import Pagination from '../../../components/layout/Pagination';
import ConfirmModal from '../../rides/components/ConfirmModal';
import {
  cancelRecurringSubscription,
  getMyRecurringRides,
  getMyRecurringSubscriptions,
  getRecurringRideDetails,
  updateRecurringRideStatus,
} from '../api/recurring-ride.api';
import ScheduleCardActivity from '../components/ScheduleCardActivity';
import {
  formatTime12h,
  RECURRING_STATUS_STYLES,
  SUBSCRIPTION_STATUS_STYLES,
  WEEKDAYS,
} from '../constants/recurring-ride.constants';
import type {
  RecurringRide,
  RecurringRideDetails,
  RecurringRideStatus,
  RecurringSubscription,
} from '../types/recurring-ride.types';

type ActiveTab = 'driving' | 'bookings';

const STATUS_TABS: { label: string; value: RecurringRideStatus | '' }[] = [
  { label: 'All Schedules', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'Paused', value: 'paused' },
  { label: 'Cancelled', value: 'cancelled' },
];

export default function RecurringRidesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab: ActiveTab =
    searchParams.get('tab') === 'bookings' ? 'bookings' : 'driving';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  const [hasUserSwitchedTab, setHasUserSwitchedTab] = useState(
    searchParams.has('tab'),
  );

  // Driver schedules state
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

  // Passenger recurring subscriptions state
  const [mySubscriptions, setMySubscriptions] = useState<
    RecurringSubscription[]
  >([]);
  const [subScheduleDetailsById, setSubScheduleDetailsById] = useState<
    Record<string, RecurringRideDetails>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<RecurringRide | null>(null);
  const [cancelSubTarget, setCancelSubTarget] =
    useState<RecurringSubscription | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRecurringData() {
      setLoading(true);
      setError('');
      try {
        const [driverRes, passengerSubs] = await Promise.all([
          getMyRecurringRides({
            page,
            limit: 10,
            status: statusFilter,
            search: appliedSearch,
          }),
          getMyRecurringSubscriptions().catch(() => []),
        ]);

        if (!active) return;

        setSchedules(driverRes.schedules);
        setTotalPages(Math.max(1, driverRes.pagination.totalPages));
        setMySubscriptions(passengerSubs);

        // Auto-open passenger bookings tab if user only has recurring bookings
        if (
          !hasUserSwitchedTab &&
          driverRes.schedules.length === 0 &&
          passengerSubs.length > 0 &&
          !statusFilter &&
          !appliedSearch
        ) {
          setActiveTab('bookings');
        }

        // Load details for driver schedules and passenger-subscribed schedules in parallel
        const driverIds = driverRes.schedules.map((s) => s.id);
        const subScheduleIds = [
          ...new Set(passengerSubs.map((sub) => sub.recurringRideId)),
        ];
        const allUniqueIds = [...new Set([...driverIds, ...subScheduleIds])];

        if (allUniqueIds.length > 0) {
          const detailResults = await Promise.allSettled(
            allUniqueIds.map((id) => getRecurringRideDetails(id)),
          );
          if (!active) return;

          const nextDriverMap: Record<
            string,
            Pick<RecurringRideDetails, 'subscriptions' | 'upcomingRides'>
          > = {};
          const nextSubMap: Record<string, RecurringRideDetails> = {};

          detailResults.forEach((result, idx) => {
            if (result.status === 'fulfilled') {
              const id = allUniqueIds[idx];
              nextSubMap[id] = result.value;
              if (driverIds.includes(id)) {
                nextDriverMap[id] = {
                  subscriptions: result.value.subscriptions,
                  upcomingRides: result.value.upcomingRides,
                };
              }
            }
          });

          setDetailsById(nextDriverMap);
          setSubScheduleDetailsById(nextSubMap);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load recurring rides.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRecurringData();
    return () => {
      active = false;
    };
  }, [page, statusFilter, appliedSearch, hasUserSwitchedTab]);

  function handleTabChange(nextTab: ActiveTab) {
    setHasUserSwitchedTab(true);
    setActiveTab(nextTab);
    setSearchParams(nextTab === 'bookings' ? { tab: 'bookings' } : {}, {
      replace: true,
    });
  }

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

  async function handleConfirmCancelSubscription() {
    if (!cancelSubTarget) return;
    setActionId(cancelSubTarget.id);
    setError('');
    try {
      const updated = await cancelRecurringSubscription(cancelSubTarget.id);
      setMySubscriptions((prev) =>
        prev.map((sub) => (sub.id === updated.id ? updated : sub)),
      );
      setCancelSubTarget(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to cancel recurring booking.',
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
            Manage recurring schedules you offer and recurring commutes
            you&apos;ve booked as a passenger.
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

      {/* Role Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#252e3e] pb-3">
        <button
          type="button"
          onClick={() => handleTabChange('bookings')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'bookings'
              ? 'border-[#36e0c0]/50 bg-[#36e0c0]/15 text-[#36e0c0]'
              : 'border-[#252e3e] bg-[#131823] text-[#929bad] hover:text-white'
          }`}
        >
          <Repeat size={14} />
          My Recurring Bookings
          <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px]">
            {mySubscriptions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('driving')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            activeTab === 'driving'
              ? 'border-[#8b78ff]/50 bg-[#8b78ff]/15 text-[#d4cbff]'
              : 'border-[#252e3e] bg-[#131823] text-[#929bad] hover:text-white'
          }`}
        >
          <CarFront size={14} />
          Schedules I Offer
          <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px]">
            {schedules.length}
          </span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading recurring rides..." />
      ) : activeTab === 'bookings' ? (
        mySubscriptions.length === 0 ? (
          <EmptyState
            title="No recurring bookings yet"
            description="When you book a recurring commute from a ride's details page, your subscription status and schedule details will appear here."
            action={
              <button
                type="button"
                onClick={() => navigate('/rides/search')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-5 py-2.5 text-xs font-semibold text-white shadow-lg"
              >
                Find a Ride
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            {mySubscriptions.map((sub) => {
              const details = subScheduleDetailsById[sub.recurringRideId];
              const schedule = details?.schedule;
              const nextUpcomingRide = details?.upcomingRides?.[0];
              const subBadge = SUBSCRIPTION_STATUS_STYLES[sub.status] ?? {
                label: sub.status,
                classes: 'border-gray-500/30 bg-gray-500/10 text-gray-300',
              };
              const isBusy = actionId === sub.id;
              const canCancel =
                sub.status === 'pending' || sub.status === 'approved';
              const driverName = schedule?.driver
                ? `${schedule.driver.firstName} ${schedule.driver.lastName}`.trim()
                : 'Ridezo Driver';

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-[#252e3e] bg-[#131823] p-5 transition hover:border-[#36e0c0]/40"
                >
                  {/* Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202838] pb-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-full border border-[#36e0c0]/30 bg-[#36e0c0]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#36e0c0]">
                        Recurring Commute
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${subBadge.classes}`}
                      >
                        {subBadge.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#929bad]">
                        #SUB-{sub.id.slice(-5).toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {nextUpcomingRide && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/rides/${nextUpcomingRide.id}`)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#30394b] bg-[#161b27] px-3 py-1.5 text-xs font-medium text-[#d4d9e8] transition hover:text-white"
                        >
                          <Eye size={13} />
                          View Next Ride
                        </button>
                      )}

                      {canCancel && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setCancelSubTarget(sub)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <XCircle size={13} />
                          {sub.status === 'pending'
                            ? 'Cancel Request'
                            : 'Leave Commute'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="space-y-3 md:col-span-2">
                      {/* Passenger's Selected Days */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {WEEKDAYS.map((day) => {
                          const isBookedDay = sub.daysOfWeek.includes(
                            day.value,
                          );
                          return (
                            <span
                              key={day.value}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                isBookedDay
                                  ? 'bg-[#36e0c0]/20 text-[#36e0c0] ring-1 ring-[#36e0c0]/40'
                                  : 'bg-[#1a2030] text-[#5e6880]'
                              }`}
                            >
                              {day.short}
                            </span>
                          );
                        })}
                      </div>

                      {/* Route */}
                      {schedule ? (
                        <div className="flex flex-wrap items-center gap-2 text-lg font-bold text-white">
                          <span>{schedule.origin.name}</span>
                          <ArrowRight size={16} className="text-[#36e0c0]" />
                          <span>{schedule.destination.name}</span>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold text-white">
                          Recurring Schedule #
                          {sub.recurringRideId.slice(-5).toUpperCase()}
                        </p>
                      )}

                      {/* Meta */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#929bad]">
                        {schedule && (
                          <span className="inline-flex items-center gap-1.5 text-[#c7cddd]">
                            <Clock size={13} className="text-[#36e0c0]" />
                            Departs {formatTime12h(schedule.departureTime)} IST
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-[#c7cddd]">
                          <UserRound size={13} className="text-[#8b78ff]" />
                          Driver: {driverName}
                        </span>
                        {details?.upcomingRides && (
                          <span className="inline-flex items-center gap-1.5 text-[#c7cddd]">
                            <Calendar size={13} className="text-[#8b78ff]" />
                            {details.upcomingRides.length} upcoming ride
                            {details.upcomingRides.length === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>

                      {/* Status Explanation / Rejection Reason */}
                      <p className="rounded-xl border border-[#222b3b] bg-[#0f141e] px-3 py-2 text-[11px] text-[#929bad]">
                        {sub.status === 'pending' &&
                          'Waiting for the driver to approve your recurring seat request.'}
                        {sub.status === 'approved' &&
                          'Approved! Your seats are automatically reserved on upcoming rides for your selected days and appear in My Rides.'}
                        {sub.status === 'rejected' &&
                          (sub.rejectionReason
                            ? `Rejected: ${sub.rejectionReason}`
                            : 'Your recurring commute request was declined by the driver.')}
                        {sub.status === 'cancelled' &&
                          'This recurring commute subscription has been cancelled.'}
                      </p>
                    </div>

                    {/* Right Summary Box */}
                    <div className="rounded-xl border border-[#222b3b] bg-[#0f141e] p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#929bad]">Seats Reserved</span>
                        <span className="font-semibold text-white">
                          {sub.seatsRequested} Seat
                          {sub.seatsRequested > 1 ? 's' : ''}
                        </span>
                      </div>

                      {schedule && (
                        <>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[#929bad]">Fare / Seat</span>
                            <span className="font-semibold text-white">
                              ₹{schedule.pricePerSeat}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center justify-between border-t border-[#202838] pt-2">
                            <span className="text-[#929bad]">
                              Est. Weekly ({sub.daysOfWeek.length}d)
                            </span>
                            <span className="text-sm font-bold text-[#36e0c0]">
                              ₹
                              {(
                                schedule.pricePerSeat *
                                sub.seatsRequested *
                                sub.daysOfWeek.length
                              ).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </>
                      )}

                      {schedule?.vehicle && (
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
                </div>
              );
            })}
          </div>
        )
      ) : (
        <>
          {/* Info Banner */}
          <div className="rounded-2xl border border-[#8b78ff]/25 bg-[#8b78ff]/5 p-4 text-xs text-[#c7cddd]">
            <div className="flex items-start gap-2.5">
              <Repeat size={16} className="mt-0.5 shrink-0 text-[#a999ff]" />
              <p>
                <strong className="text-white">
                  Schedule Template Architecture:
                </strong>{' '}
                Recurring schedules automatically generate individual bookable
                rides 7 days ahead. Pausing stops new rides without touching
                past trips.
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

            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full sm:w-72"
            >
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

          {schedules.length === 0 ? (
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
                              {schedule.vehicle.brand} {schedule.vehicle.model}{' '}
                              ({schedule.vehicle.year})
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
        </>
      )}

      {/* Cancel driver schedule modal */}
      <ConfirmModal
        isOpen={Boolean(cancelTarget)}
        title="Cancel Recurring Schedule?"
        message="This will permanently cancel the recurring schedule and cancel any upcoming unstarted rides generated from it."
        confirmLabel="Yes, Cancel Schedule"
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setCancelTarget(null)}
        isLoading={Boolean(actionId)}
      />

      {/* Cancel passenger recurring booking modal */}
      <ConfirmModal
        isOpen={Boolean(cancelSubTarget)}
        title="Cancel Recurring Booking?"
        message="You will no longer be auto-booked on future rides for this recurring schedule."
        confirmLabel="Yes, Cancel Booking"
        onConfirm={() => void handleConfirmCancelSubscription()}
        onClose={() => setCancelSubTarget(null)}
        isLoading={Boolean(actionId)}
      />
    </div>
  );
}
