import { useEffect, useState } from 'react';
import {
  FiCheckCircle,
  FiEye,
  FiPauseCircle,
  FiRepeat,
  FiXCircle,
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import AdminPageHeader from '../../components/common/AdminPageHeader';
import AdminSummaryCard from '../../components/common/AdminSummaryCard';
import AdminSearchBar from '../../components/common/AdminSearchBar';
import AdminTableContainer from '../../components/common/AdminTableContainer';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../../../components/layout/Pagination';
import UserAvatar from '../../../../components/UserAvatar';
import EmptyState from '../../../../components/EmptyState';
import LoadingState from '../../../../components/LoadingState';
import {
  formatDaysShort,
  formatTime12h,
} from '../../../recurring-rides/constants/recurring-ride.constants';
import type { RecurringRideStatus } from '../../../recurring-rides/types/recurring-ride.types';
import AdminRecurringRideModal from '../components/AdminRecurringRideModal';
import {
  getAdminRecurringRides,
  type AdminRecurringRideListResponse,
} from '../api/admin-recurring-rides.api';

interface AdminRecurringRidesPageProps {
  accessToken: string;
}

const PAGE_SIZE = 10;

export default function AdminRecurringRidesPage({
  accessToken,
}: AdminRecurringRidesPageProps) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecurringRideStatus | ''>(
    '',
  );
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AdminRecurringRideListResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(
    null,
  );

  const navigate = useNavigate();

  useEffect(() => {
    let isActive = true;

    const fetchSchedules = async () => {
      setIsLoading(true);
      setError('');

      try {
        const response = await getAdminRecurringRides(accessToken, {
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          status: statusFilter || undefined,
        });

        if (isActive) {
          setResult(response);
        }
      } catch (err: unknown) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load recurring schedules. Please try again.',
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void fetchSchedules();

    return () => {
      isActive = false;
    };
  }, [accessToken, page, search, statusFilter]);

  const schedules = result?.schedules ?? [];
  const pagination = result?.pagination;

  const totalSchedules = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 1;

  const activeOnPage = schedules.filter((s) => s.status === 'active').length;
  const pausedOnPage = schedules.filter((s) => s.status === 'paused').length;
  const cancelledOnPage = schedules.filter(
    (s) => s.status === 'cancelled',
  ).length;

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatusFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || statusFilter);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6 font-sans lg:p-8">
      <AdminPageHeader
        title="Recurring Rides"
        description="Monitor recurring commute templates, commuter subscriptions, and upcoming generated rides."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminSummaryCard
          title="Total schedules"
          value={
            isLoading && !result ? '—' : totalSchedules.toLocaleString('en-IN')
          }
          description="All recurring templates"
          icon={<FiRepeat size={18} />}
          iconClassName="bg-[#C37DF5]/10 text-[#C37DF5]"
        />

        <AdminSummaryCard
          title="Active on page"
          value={isLoading && !result ? '—' : activeOnPage}
          description="Auto-generating rides"
          icon={<FiCheckCircle size={18} />}
          iconClassName="bg-[#34D399]/10 text-[#34D399]"
        />

        <AdminSummaryCard
          title="Paused on page"
          value={isLoading && !result ? '—' : pausedOnPage}
          description="Temporarily paused"
          icon={<FiPauseCircle size={18} />}
          iconClassName="bg-amber-500/10 text-amber-400"
        />

        <AdminSummaryCard
          title="Cancelled on page"
          value={isLoading && !result ? '—' : cancelledOnPage}
          description="Cancelled by driver"
          icon={<FiXCircle size={18} />}
          iconClassName="bg-red-500/10 text-red-400"
        />
      </div>

      {/* Recurring Schedules Table */}
      <AdminTableContainer
        title="Recurring schedules"
        description="Inspect route corridors, weekly cadence, attached vehicles, and commuter subscriptions."
        actions={
          <>
            <AdminSearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={handleSearch}
              placeholder="Search origin or destination..."
            />

            <select
              aria-label="Filter by schedule status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as RecurringRideStatus | '');
                setPage(1);
              }}
              className="rounded-xl border border-[#263044] bg-[#080B12] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#C37DF5]/60 focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {(searchInput || statusFilter) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl border border-[#263044] bg-[#080B12] px-4 py-2 text-xs font-semibold text-[#A7B0C0] transition hover:border-[#C37DF5]/40 hover:text-[#F8FAFC]"
              >
                Clear
              </button>
            )}
          </>
        }
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-[#707B8F]">
              {isLoading
                ? 'Loading results...'
                : hasActiveFilters
                  ? `Showing ${schedules.length} matching on page ${page} (${totalSchedules} total)`
                  : totalSchedules === 0
                    ? 'No schedules to display'
                    : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                        (page - 1) * PAGE_SIZE + schedules.length,
                        totalSchedules,
                      )} of ${totalSchedules} schedules`}
            </p>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        }
      >
        {error && (
          <div className="m-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 sm:mx-6">
            <p role="alert" className="text-xs text-red-300">
              {error}
            </p>
          </div>
        )}

        <table className="w-full min-w-[860px] text-left">
          <thead className="bg-[#06080D]">
            <tr className="border-b border-[#263044] text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
              <th className="px-4 py-3.5 lg:px-6">Route &amp; Stops</th>
              <th className="px-4 py-3.5 lg:px-6">Driver</th>
              <th className="hidden px-4 py-3.5 sm:table-cell lg:px-6">
                Cadence &amp; Time
              </th>
              <th className="hidden px-4 py-3.5 lg:table-cell lg:px-6">
                Vehicle
              </th>
              <th className="px-4 py-3.5 lg:px-6">Seats &amp; Fare</th>
              <th className="px-4 py-3.5 lg:px-6">Status</th>
              <th className="px-4 py-3.5 text-right lg:px-6">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#263044]">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-6 py-14 text-center">
                  <LoadingState />
                </td>
              </tr>
            ) : !error && schedules.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10">
                  <EmptyState
                    title="No recurring schedules found"
                    description={
                      hasActiveFilters
                        ? 'No schedules match your search or status filter.'
                        : 'There are currently no recurring schedules to display.'
                    }
                    icon={<FiRepeat size={28} />}
                  />
                </td>
              </tr>
            ) : (
              schedules.map((schedule) => (
                <tr
                  key={schedule.id}
                  className="transition hover:bg-white/[0.01]"
                >
                  {/* Route & Stops */}
                  <td className="min-w-0 px-4 py-3.5 lg:px-6">
                    <p className="truncate text-xs font-medium text-[#F8FAFC]">
                      {schedule.origin.name} → {schedule.destination.name}
                    </p>
                    <span className="mt-1 inline-block rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-[#A7B0C0]">
                      {schedule.stops.length > 0
                        ? `+${schedule.stops.length} ${schedule.stops.length === 1 ? 'stop' : 'stops'}`
                        : 'Direct route'}
                    </span>
                  </td>

                  {/* Driver */}
                  <td className="min-w-0 px-4 py-3.5 lg:px-6">
                    {schedule.driver ? (
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar
                          firstName={schedule.driver.firstName}
                          lastName={schedule.driver.lastName}
                          profilePhoto={schedule.driver.profilePhoto}
                        />
                        <p className="truncate text-xs font-medium text-[#F8FAFC]">
                          {schedule.driver.firstName} {schedule.driver.lastName}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-[#707B8F]">
                        Driver unavailable
                      </span>
                    )}
                  </td>

                  {/* Cadence & Time */}
                  <td className="hidden whitespace-nowrap px-4 py-3.5 sm:table-cell lg:px-6">
                    <p className="text-xs text-[#F8FAFC]">
                      {formatDaysShort(schedule.daysOfWeek)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#707B8F]">
                      {formatTime12h(schedule.departureTime)} IST
                    </p>
                  </td>

                  {/* Vehicle */}
                  <td className="hidden px-4 py-3.5 lg:table-cell lg:px-6">
                    {schedule.vehicle ? (
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#F8FAFC]">
                          {schedule.vehicle.brand} {schedule.vehicle.model}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#707B8F]">
                          {schedule.vehicle.registrationNumber}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-[#707B8F]">—</span>
                    )}
                  </td>

                  {/* Seats & Fare */}
                  <td className="whitespace-nowrap px-4 py-3.5 lg:px-6">
                    <p className="text-xs font-medium text-[#F8FAFC]">
                      {schedule.totalSeats} seats
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#C37DF5]">
                      ₹{schedule.pricePerSeat}/seat
                    </p>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3.5 lg:px-6">
                    <StatusBadge status={schedule.status} />
                  </td>

                  {/* Actions */}
                  <td className="whitespace-nowrap px-4 py-3.5 text-right lg:px-6">
                    <button
                      type="button"
                      onClick={() => setSelectedScheduleId(schedule.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#263044] bg-[#080B12] px-3 py-1.5 text-xs font-medium text-[#C37DF5] transition hover:bg-[#C37DF5]/10"
                    >
                      <FiEye size={13} />
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminTableContainer>

      <AdminRecurringRideModal
        accessToken={accessToken}
        scheduleId={selectedScheduleId}
        onClose={() => setSelectedScheduleId(null)}
        onViewDriver={(driverId) => {
          setSelectedScheduleId(null);
          navigate(`/admin/users/${driverId}`);
        }}
      />
    </div>
  );
}
