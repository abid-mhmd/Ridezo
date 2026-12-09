import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

import LoadingState from '../../../../components/LoadingState';
import Pagination from '../../../../components/layout/Pagination';
import {
  SAFETY_CATEGORY_LABELS,
  SAFETY_SEVERITY_STYLES,
  SAFETY_STATUS_STYLES,
  SAFETY_TYPE_LABELS,
} from '../../../safety/constants/safety.constants';
import type {
  SafetyIncidentCounts,
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../../safety/types/safety.types';
import { getAdminSafetyIncidents } from '../api/admin-safety.api';
import AdminSafetyIncidentDetailsModal from '../components/AdminSafetyIncidentDetailsModal';
import { ADMIN_SAFETY_MESSAGES } from '../constants/admin-safety.constants';
import type { AdminSafetyIncident } from '../types/admin-safety.types';

interface AdminSafetyIncidentsPageProps {
  accessToken: string;
}

const DEFAULT_COUNTS: SafetyIncidentCounts = {
  total: 0,
  open: 0,
  investigating: 0,
  resolved: 0,
  dismissed: 0,
  criticalSos: 0,
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatUserName(
  user: { firstName?: string; lastName?: string; email?: string } | null,
  fallbackId: string,
): string {
  if (!user) return `#${fallbackId.slice(-6).toUpperCase()}`;
  const full = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  return full || user.email || `#${fallbackId.slice(-6).toUpperCase()}`;
}

export default function AdminSafetyIncidentsPage({
  accessToken,
}: AdminSafetyIncidentsPageProps) {
  const [incidents, setIncidents] = useState<AdminSafetyIncident[]>([]);
  const [counts, setCounts] = useState<SafetyIncidentCounts>(DEFAULT_COUNTS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SafetyIncidentStatus | ''>(
    '',
  );
  const [typeFilter, setTypeFilter] = useState<SafetyIncidentType | ''>('');
  const [severityFilter, setSeverityFilter] = useState<
    SafetyIncidentSeverity | ''
  >('');

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );

  const [refreshKey, setRefreshKey] = useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = useState('');
  const [error, setError] = useState('');

  const currentQueryKey = `${page}|${statusFilter}|${typeFilter}|${severityFilter}|${appliedSearch}|${refreshKey}`;
  const isLoading = loadedQueryKey !== currentQueryKey;

  useEffect(() => {
    let isActive = true;

    getAdminSafetyIncidents(accessToken, {
      page,
      limit: 10,
      status: statusFilter,
      type: typeFilter,
      severity: severityFilter,
      search: appliedSearch,
    })
      .then((result) => {
        if (!isActive) return;
        setIncidents(result.incidents);
        setCounts(result.counts);
        setTotalPages(result.totalPages);
        setError('');
        setLoadedQueryKey(currentQueryKey);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof Error
            ? err.message
            : ADMIN_SAFETY_MESSAGES.LOAD_LIST_FAILED,
        );
        setLoadedQueryKey(currentQueryKey);
      });

    return () => {
      isActive = false;
    };
  }, [
    accessToken,
    page,
    statusFilter,
    typeFilter,
    severityFilter,
    appliedSearch,
    currentQueryKey,
  ]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setTypeFilter('');
    setSeverityFilter('');
    setPage(1);
  };

  const urgentIncidents = incidents
    .filter(
      (inc) =>
        (inc.status === 'open' || inc.status === 'investigating') &&
        (inc.type === 'sos' ||
          inc.severity === 'critical' ||
          inc.severity === 'high'),
    )
    .slice(0, 3);

  const hasFilters = Boolean(
    appliedSearch || statusFilter || typeFilter || severityFilter,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
            <ShieldAlert size={18} />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Safety &amp; Incidents
            </h1>
            <p className="text-xs text-[#929bad]">
              Monitor SOS alerts, safety check-ins, and user-submitted safety
              reports.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#263044] bg-[#111722] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#C37DF5]/40 hover:text-white"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: 'Critical SOS',
            value: counts.criticalSos,
            sub: 'Urgent priority',
            accent: 'border-rose-500/35 text-rose-300',
          },
          {
            label: 'Open',
            value: counts.open,
            sub: 'Requires triage',
            accent: 'border-amber-500/30 text-amber-300',
          },
          {
            label: 'Investigating',
            value: counts.investigating,
            sub: 'Under review',
            accent: 'border-sky-500/30 text-sky-300',
          },
          {
            label: 'Resolved',
            value: counts.resolved,
            sub: 'Closed safely',
            accent: 'border-emerald-500/30 text-emerald-300',
          },
          {
            label: 'Dismissed',
            value: counts.dismissed,
            sub: 'No action needed',
            accent: 'border-[#263044] text-slate-300',
          },
          {
            label: 'Total Logged',
            value: counts.total,
            sub: 'All incidents',
            accent: 'border-[#C37DF5]/30 text-[#C37DF5]',
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl border bg-[#111722] p-4 ${card.accent}`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
              {card.label}
            </p>
            <p className="mt-1.5 text-2xl font-bold">{card.value}</p>
            <p className="mt-0.5 text-[10px] text-[#707B8F]">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Requires Immediate Operational Attention */}
      {!isLoading && urgentIncidents.length > 0 && (
        <section className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-[#1f121b] via-[#131522] to-[#111722] p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-rose-200">
              Requires Immediate Operational Attention
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {urgentIncidents.map((inc) => (
              <div
                key={inc.id}
                className="flex flex-col justify-between rounded-xl border border-rose-500/25 bg-[#0b0f19]/90 p-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${SAFETY_SEVERITY_STYLES[inc.severity]}`}
                    >
                      {inc.type === 'sos' ? 'SOS Triggered' : inc.severity}
                    </span>
                    <span className="font-mono text-[10px] text-[#929bad]">
                      #INC-{inc.id.slice(-6).toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-white">
                    {inc.ride
                      ? `${inc.ride.originName.split(',')[0]} → ${inc.ride.destinationName.split(',')[0]}`
                      : SAFETY_CATEGORY_LABELS[inc.category]}
                  </p>

                  <p className="text-[11px] text-[#929bad]">
                    Reporter: {formatUserName(inc.reporter, inc.reporterId)}
                  </p>

                  <p className="line-clamp-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                    {inc.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#263044] pt-2.5 text-[11px]">
                  <span className="text-[#707B8F]">
                    {formatDateTime(inc.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#C37DF5] transition hover:text-white"
                  >
                    Inspect Incident
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filter Bar */}
      <section className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#263044] bg-[#111722] p-3.5">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex min-w-[220px] flex-1 items-center"
        >
          <Search
            size={14}
            className="pointer-events-none absolute left-3 text-[#707B8F]"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by incident ID, ride ID, or description..."
            className="w-full rounded-xl border border-[#263044] bg-[#080b12] py-2 pl-9 pr-8 text-xs text-white placeholder-[#707B8F] focus:border-[#C37DF5] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setAppliedSearch('');
                setPage(1);
              }}
              className="absolute right-2.5 cursor-pointer text-[#707B8F] hover:text-white"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </form>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as SafetyIncidentStatus | '');
            setPage(1);
          }}
          className="rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs text-slate-200 focus:border-[#C37DF5] focus:outline-none"
        >
          <option value="">Status: All</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as SafetyIncidentType | '');
            setPage(1);
          }}
          className="rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs text-slate-200 focus:border-[#C37DF5] focus:outline-none"
        >
          <option value="">Type: All</option>
          <option value="sos">Emergency SOS</option>
          <option value="safety_report">Safety Report</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value as SafetyIncidentSeverity | '');
            setPage(1);
          }}
          className="rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs text-slate-200 focus:border-[#C37DF5] focus:outline-none"
        >
          <option value="">Severity: All</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="cursor-pointer rounded-xl border border-[#263044] bg-[#080b12] px-3 py-2 text-xs font-medium text-[#A7B0C0] transition hover:text-white"
          >
            Reset
          </button>
        )}
      </section>

      {/* Incidents Table */}
      <section className="overflow-hidden rounded-2xl border border-[#263044] bg-[#111722]">
        {isLoading ? (
          <div className="p-8">
            <LoadingState message="Loading safety incidents..." />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertTriangle size={24} className="mx-auto text-rose-400" />
            <p className="mt-2 text-xs text-rose-300">{error}</p>
          </div>
        ) : incidents.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck size={28} className="mx-auto text-emerald-400" />
            <p className="mt-2 text-sm font-semibold text-white">
              No safety incidents found
            </p>
            <p className="mt-1 text-xs text-[#929bad]">
              No records match your current filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#263044] bg-[#0a0e17] text-[10px] font-bold uppercase tracking-wider text-[#707B8F]">
                  <th className="px-4 py-3">Incident &amp; Trigger</th>
                  <th className="px-4 py-3">Trip Route</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Safety Check</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Logged At</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263044]/70">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="transition hover:bg-[#171f30]/70">
                    <td className="px-4 py-3.5">
                      <p className="font-mono font-bold text-white">
                        #INC-{inc.id.slice(-6).toUpperCase()}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#C37DF5]">
                        {SAFETY_TYPE_LABELS[inc.type]} ·{' '}
                        {SAFETY_CATEGORY_LABELS[inc.category]}
                      </p>
                    </td>

                    <td className="px-4 py-3.5">
                      {inc.ride ? (
                        <>
                          <p className="font-semibold text-slate-200">
                            {inc.ride.originName.split(',')[0]} →{' '}
                            {inc.ride.destinationName.split(',')[0]}
                          </p>
                          <p className="font-mono text-[10px] text-[#707B8F]">
                            #TRP-{inc.ride.id.slice(-5).toUpperCase()}
                          </p>
                        </>
                      ) : (
                        <span className="text-[#707B8F]">General Report</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <p className="font-medium text-white">
                        {formatUserName(inc.reporter, inc.reporterId)}
                      </p>
                      {inc.reporter?.email && (
                        <p className="text-[10px] text-[#707B8F]">
                          {inc.reporter.email}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${SAFETY_SEVERITY_STYLES[inc.severity]}`}
                      >
                        {inc.severity}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      {inc.safetyConfirmedAt ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 size={11} />
                          Confirmed Safe
                        </span>
                      ) : inc.type === 'sos' ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          Awaiting Check-In
                        </span>
                      ) : (
                        <span className="text-[#707B8F]">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${SAFETY_STATUS_STYLES[inc.status]}`}
                      >
                        {inc.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-[#A7B0C0]">
                      {formatDateTime(inc.createdAt)}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedIncidentId(inc.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C37DF5]/35 bg-[#C37DF5]/10 px-3 py-1.5 text-xs font-semibold text-[#C37DF5] transition hover:bg-[#C37DF5]/20 hover:text-white"
                      >
                        <Eye size={13} />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {!isLoading && !error && totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Incident Details Slide-Over Modal */}
      <AdminSafetyIncidentDetailsModal
        incidentId={selectedIncidentId}
        accessToken={accessToken}
        onClose={() => setSelectedIncidentId(null)}
        onUpdated={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
