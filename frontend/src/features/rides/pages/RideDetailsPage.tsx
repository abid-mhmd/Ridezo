import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  CarFront,
  CheckCircle2,
  Clock,
  LoaderCircle,
  MessageSquare,
  Phone,
  Share2,
  Star,
} from 'lucide-react';

import { getRideDetails } from '../api/ride.api';
import { createBooking } from '../../bookings/api/booking.api';
import { getMyProfile } from '../../user/api/profile.api';
import {
  cancelRecurringSubscription,
  getMyRecurringSubscriptions,
  getRecurringRideDetails,
  requestRecurringSubscription,
} from '../../recurring-rides/api/recurring-ride.api';
import type {
  RecurringRide,
  RecurringSubscription,
} from '../../recurring-rides/types/recurring-ride.types';
import CoPassengerSummaryCard from '../components/CoPassengerSummaryCard';
import BookingSidebar, {
  type PassengerDraft,
} from '../components/BookingSidebar';
import type { Ride } from '../types/ride.types';
import type {
  BookingPassengerDetail,
  PassengerGender,
} from '../../bookings/types/booking-types';
import { useStartConversation } from '../../chat/hooks/useStartConversation';

const formatDepartureTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

const formatTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (startIso: string, endIso?: string) => {
  if (!endIso) return '—';
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) return '—';
  const mins = Math.round(diffMs / 60000);
  const hrs = Math.floor(mins / 60);
  return hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m`;
};

const formatPreference = (value?: string) =>
  value
    ? value
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : 'Not specified';

const getAgeFromDob = (dob?: string): number | '' => {
  if (!dob) return '';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 1 && age <= 120 ? age : '';
};

const EMPTY_DRAFT: PassengerDraft = { name: '', gender: '', age: '' };

export default function RideDetailsPage() {
  const { rideId } = useParams<{ rideId: string }>();
  const navigate = useNavigate();

  const [ride, setRide] = useState<Ride | null>(null);
  const [selfDefaults, setSelfDefaults] = useState<PassengerDraft>(EMPTY_DRAFT);
  const [recurringSchedule, setRecurringSchedule] =
    useState<RecurringRide | null>(null);
  const [existingSubscription, setExistingSubscription] =
    useState<RecurringSubscription | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const { startConversation, openingKey, chatError } = useStartConversation();

  useEffect(() => {
    let isMounted = true;

    async function load() {
      if (!rideId) {
        setError('Invalid ride ID.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');
        setRecurringSchedule(null);
        setExistingSubscription(null);

        const [rideData, profile] = await Promise.all([
          getRideDetails(rideId),
          getMyProfile().catch(() => null),
        ]);

        if (!isMounted) return;

        const gender: PassengerGender | '' =
          profile?.gender === 'male' ||
          profile?.gender === 'female' ||
          profile?.gender === 'other'
            ? profile.gender
            : '';

        setRide(rideData);
        setCurrentUserId(profile?.id ?? '');
        setSelfDefaults({
          name: profile
            ? `${profile.firstName} ${profile.lastName}`.trim()
            : '',
          gender,
          age: getAgeFromDob(profile?.dateOfBirth),
        });

        if (rideData.recurringRideId && profile?.id !== rideData.driverId) {
          const [details, mySubs] = await Promise.all([
            getRecurringRideDetails(rideData.recurringRideId).catch(() => null),
            getMyRecurringSubscriptions().catch(() => []),
          ]);

          if (isMounted && details?.schedule.status === 'active') {
            setRecurringSchedule(details.schedule);
            setExistingSubscription(
              mySubs.find(
                (s) =>
                  s.recurringRideId === rideData.recurringRideId &&
                  (s.status === 'pending' || s.status === 'approved'),
              ) ?? null,
            );
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : 'Unable to load ride details.',
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void load();
    return () => {
      isMounted = false;
    };
  }, [rideId]);

  const handleBooking = async (
    seatsRequested: number,
    passengers: BookingPassengerDetail[],
  ) => {
    if (!rideId || isBooking) return;

    try {
      setIsBooking(true);
      setBookingError('');
      const booking = await createBooking({
        rideId,
        seatsRequested,
        passengers,
      });
      navigate('/booking-success', { state: { booking } });
    } catch (err) {
      setBookingError(
        err instanceof Error
          ? err.message
          : 'Unable to submit booking request.',
      );
    } finally {
      setIsBooking(false);
    }
  };

  const handleRecurringBooking = async (
    seatsRequested: number,
    daysOfWeek: number[],
    message?: string,
  ) => {
    if (!ride?.recurringRideId || isBooking) return;

    try {
      setIsBooking(true);
      setBookingError('');
      const created = await requestRecurringSubscription(ride.recurringRideId, {
        seatsRequested,
        daysOfWeek,
        ...(message && { message }),
      });
      setExistingSubscription(created);
    } catch (err) {
      setBookingError(
        err instanceof Error
          ? err.message
          : 'Unable to submit recurring commute request.',
      );
    } finally {
      setIsBooking(false);
    }
  };

  const handleCancelRecurring = async (subscriptionId: string) => {
    if (isBooking) return;

    try {
      setIsBooking(true);
      setBookingError('');
      await cancelRecurringSubscription(subscriptionId);
      setExistingSubscription(null);
    } catch (err) {
      setBookingError(
        err instanceof Error
          ? err.message
          : 'Unable to cancel recurring request.',
      );
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-sans text-xs text-[#929bad]">
        <LoaderCircle className="mr-2 animate-spin text-[#8b78ff]" size={16} />
        Loading ride details &amp; escrow data...
      </div>
    );
  }

  if (error || !ride) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center font-sans">
        <h2 className="text-sm font-semibold text-white">
          Unable to load ride
        </h2>
        <p className="mt-1 text-xs text-red-400">
          {error || 'Ride not found.'}
        </p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 cursor-pointer rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-4 py-2 text-xs font-semibold text-white"
        >
          Go Back
        </button>
      </div>
    );
  }

  const { driver, vehicle } = ride;
  const driverName = driver
    ? `${driver.firstName} ${driver.lastName}`.trim()
    : 'Ridezo Driver';
  const isDriverVerified =
    driver?.identityVerificationStatus?.toLowerCase() === 'verified';
  const isVehicleVerified = ['verified', 'approved'].includes(
    vehicle?.verificationStatus?.toLowerCase() ?? '',
  );

  const routePoints = [
    { ...ride.origin, type: 'origin' as const },
    ...(Array.isArray(ride.stops)
      ? ride.stops.map((stop) => ({ ...stop, type: 'stop' as const }))
      : []),
    { ...ride.destination, type: 'destination' as const },
  ];

  const metrics = [
    { label: 'Departure', value: formatTime(ride.departureTime) },
    {
      label: 'Duration',
      value: formatDuration(ride.departureTime, ride.estimatedArrivalTime),
    },
    {
      label: 'Est. Arrival',
      value: ride.estimatedArrivalTime
        ? formatTime(ride.estimatedArrivalTime)
        : 'Not specified',
    },
    {
      label: 'Availability',
      value: `${ride.availableSeats} left`,
      accent: true,
    },
  ];

  const preferenceItems = [
    { label: 'Smoking', value: ride.preferences?.smoking },
    { label: 'Pets', value: ride.preferences?.pets },
    { label: 'Seating Comfort', value: ride.preferences?.seatingComfort },
    { label: 'Climate Control', value: ride.preferences?.climateControl },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-5 pb-16 font-sans text-gray-100">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#929bad] transition hover:text-white"
        >
          <ArrowLeft size={14} />
          Back to Search Results
        </button>
        <span className="font-mono text-[11px] text-[#929bad]">
          Ride ID: {ride.id}
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Route Overview Banner */}
          <section className="relative space-y-4 overflow-hidden rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#8b78ff] via-[#b6a8ff] to-[#36e0c0]" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-3 py-0.5 text-[11px] font-semibold text-[#36e0c0]">
                <CheckCircle2 size={12} />
                {ride.status.toUpperCase()} DEPARTURE · Guaranteed Shared Ride
              </span>

              <div className="flex items-center gap-2">
                {[
                  { label: 'Save ride', Icon: Bookmark },
                  { label: 'Share ride', Icon: Share2 },
                ].map(({ label, Icon }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[#252e3e] bg-[#080b12] text-[#929bad] transition hover:text-white"
                  >
                    <Icon size={13} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold text-white sm:text-2xl">
                {ride.origin.name.split(',')[0]}
                <span className="text-[#8b78ff]">→</span>
                {ride.destination.name.split(',')[0]}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#929bad]">
                <Clock size={12} />
                {formatDepartureTime(ride.departureTime)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-[#252e3e] pt-3 text-xs sm:grid-cols-4">
              {metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[#252e3e] bg-[#080b12] p-2.5"
                >
                  <p className="text-[9px] uppercase text-[#929bad]">
                    {m.label}
                  </p>
                  <p
                    className={`mt-0.5 font-bold ${m.accent ? 'text-[#36e0c0]' : 'text-white'}`}
                  >
                    {m.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Route & Stopovers */}
          <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div className="border-b border-[#252e3e] pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Highway Route &amp; Stopovers
              </h2>
              <p className="text-[10px] text-[#929bad]">
                Precise milestone schedule along your corridor.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {routePoints.map((point, index) => (
                <div
                  key={point.placeId || index}
                  className="flex items-start gap-3"
                >
                  <div className="flex flex-col items-center pt-1">
                    <span
                      className={`h-3 w-3 rounded-full border-2 ${
                        point.type === 'origin'
                          ? 'border-[#36e0c0]'
                          : 'border-[#8b78ff]'
                      } bg-[#080b12]`}
                    />
                    {index < routePoints.length - 1 && (
                      <span className="my-0.5 h-10 w-0.5 bg-[#30394b]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-[#252e3e] bg-[#080b12] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-white">
                        {point.type === 'origin'
                          ? 'Pickup Point'
                          : point.type === 'destination'
                            ? 'Final Drop-off'
                            : `Stop ${index}`}
                      </p>
                      <span className="rounded bg-[#8b78ff]/10 px-2 py-0.5 text-[9px] text-[#b6a8ff]">
                        {point.type === 'origin'
                          ? 'Primary Pickup'
                          : point.type === 'destination'
                            ? 'Express Destination'
                            : 'Waypoint'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-white">
                      {point.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#929bad]">
                      {point.address}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Driver Details */}
          <section className="space-y-3 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#252e3e] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#8b78ff]">
                  HOST &amp; NAVIGATOR
                </span>
                <h2 className="text-xs font-bold text-white">Your Driver</h2>
              </div>
              <span className="text-[11px] text-[#36e0c0]">
                Member since Feb 2024
              </span>
            </div>

            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              {driver?.profilePhoto ? (
                <img
                  src={driver.profilePhoto}
                  alt={driverName}
                  className="h-14 w-14 rounded-xl border border-[#30394b] object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#202938] text-base font-bold text-white">
                  {driverName.charAt(0)}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs font-bold text-white">{driverName}</h3>
                  {isDriverVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-2 py-0.5 text-[9px] font-semibold text-[#36e0c0]">
                      <BadgeCheck size={11} />
                      Verified ID
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#929bad]">
                  <span className="flex items-center gap-1 font-medium text-amber-300">
                    <Star size={11} className="fill-amber-300 text-amber-300" />
                    {(driver?.rating ?? 4.9).toFixed(1)}
                  </span>
                  <span>· {driver?.reviewCount ?? 72} reviews</span>
                  <span>
                    · {driver?.completedRideCount ?? 120} highway trips
                  </span>
                </div>

                {driver?.phone && (
                  <a
                    href={`tel:${driver.phone}`}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#36e0c0]/25 bg-[#36e0c0]/10 px-3 py-1.5 text-xs font-semibold text-[#36e0c0] transition hover:bg-[#36e0c0]/20"
                  >
                    <Phone size={13} />
                    {driver.phone}
                  </a>
                )}

                {driver?.languages?.length ? (
                  <p className="text-[11px] text-[#929bad]">
                    Languages: {driver.languages.join(', ')}
                  </p>
                ) : null}
              </div>

              {currentUserId !== ride.driverId && (
                <button
                  type="button"
                  disabled={openingKey === ride.id}
                  onClick={() => void startConversation({ rideId: ride.id })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#30394b] bg-[#161b27] px-3.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[#202838] disabled:opacity-50"
                >
                  <MessageSquare size={13} className="text-[#8b78ff]" />
                  {openingKey === ride.id ? 'Opening...' : 'Message Driver'}
                </button>
              )}
            </div>
            {chatError && <p className="text-xs text-red-400">{chatError}</p>}
          </section>

          {/* Co-Passengers Safety Breakdown */}
          <CoPassengerSummaryCard summary={ride.coPassengerSummary} />

          {/* Vehicle Details */}
          <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#252e3e] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-[#8b78ff]">
                  HIGHWAY MACHINE
                </span>
                <h2 className="text-xs font-bold text-white">
                  {vehicle
                    ? `${vehicle.brand} ${vehicle.model} (${vehicle.year})`
                    : 'Vehicle details'}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#36e0c0]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#36e0c0]">
                <BadgeCheck size={12} />
                {isVehicleVerified
                  ? 'Verified Vehicle'
                  : 'Verification Pending'}
              </span>
            </div>

            <div className="flex flex-col items-center gap-4 sm:flex-row">
              {vehicle?.vehiclePhoto ? (
                <img
                  src={vehicle.vehiclePhoto}
                  alt={`${vehicle.brand} ${vehicle.model}`}
                  className="h-28 w-full rounded-xl border border-[#252e3e] object-cover sm:w-44"
                />
              ) : (
                <div className="flex h-28 w-full items-center justify-center rounded-xl border border-[#252e3e] bg-[#080b12] text-[#929bad] sm:w-44">
                  <CarFront size={32} />
                </div>
              )}

              <div className="grid w-full flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  {
                    label: 'CLIMATE CONTROL',
                    value: formatPreference(ride.preferences?.climateControl),
                  },
                  {
                    label: 'COLOR',
                    value: vehicle?.color || '—',
                    capitalize: true,
                  },
                  {
                    label: 'REGISTRATION',
                    value: vehicle?.registrationNumber || '—',
                    mono: true,
                  },
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="space-y-0.5 rounded-xl border border-[#252e3e] bg-[#080b12] p-3"
                  >
                    <p className="text-[9px] font-bold uppercase text-[#929bad]">
                      {spec.label}
                    </p>
                    <p
                      className={`text-xs font-semibold text-white ${spec.capitalize ? 'capitalize' : ''} ${spec.mono ? 'font-mono' : ''}`}
                    >
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Ride Preferences */}
          <section className="space-y-3 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Ride Preferences
              </h2>
              <p className="text-[10px] text-[#929bad]">
                Comfort settings and cabin rules.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {preferenceItems.map((pref) => (
                <div
                  key={pref.label}
                  className="rounded-xl border border-[#252e3e] bg-[#080b12] p-3"
                >
                  <p className="text-[9px] uppercase text-[#929bad]">
                    {pref.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-white">
                    {formatPreference(pref.value)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Pickup Instructions */}
          {ride.pickupInstructions && (
            <section className="rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Pickup Instructions
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#929bad]">
                {ride.pickupInstructions}
              </p>
            </section>
          )}
        </div>

        {/* Sticky Booking Sidebar */}
        <BookingSidebar
          pricePerSeat={ride.pricePerSeat}
          availableSeats={ride.availableSeats}
          rideStatus={ride.status}
          selfDefaults={selfDefaults}
          isBooking={isBooking}
          bookingError={bookingError}
          recurringSchedule={recurringSchedule}
          existingSubscription={existingSubscription}
          onBook={(seats, passengers) => void handleBooking(seats, passengers)}
          onBookRecurring={(seats, days, msg) =>
            void handleRecurringBooking(seats, days, msg)
          }
          onCancelRecurring={(subId) => void handleCancelRecurring(subId)}
        />
      </div>
    </main>
  );
}
