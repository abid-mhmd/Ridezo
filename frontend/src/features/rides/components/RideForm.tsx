import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, CheckCircle2, IndianRupee, Plus, Trash2 } from 'lucide-react';
import {
  formatDaysShort,
  formatTime12h,
} from '../../recurring-rides/constants/recurring-ride.constants';
import type { RecurringRide } from '../../recurring-rides/types/recurring-ride.types';
import LocationPicker from './LocationPicker';
import RideScheduleSection from './RideScheduleSection';
import {
  getTodayLocalDate,
  isoToDateTimeParts,
  partsToDate,
  type DateTimeParts,
} from '../utils/date-time.utils';
import type { Vehicle } from '../../vehicles/types/vehicle.types';
import type { Ride, RideLocation, RidePreferences } from '../types/ride.types';

export interface RecurringScheduleFormValues {
  daysOfWeek: number[];
  departureTime: string;
  startDate: string;
  endDate: string;
}

export interface RideFormSubmitValues {
  vehicleId: string;
  origin: RideLocation;
  destination: RideLocation;
  stops: RideLocation[];
  departureTime: string;
  estimatedArrivalTime?: string;
  totalSeats: number;
  pricePerSeat: number;
  preferences: RidePreferences;
  pickupInstructions?: string;
  recurringSchedule?: RecurringScheduleFormValues;
}

interface RideFormProps {
  mode: 'create' | 'edit';
  isRecurring?: boolean;
  onRecurringChange?: (isRecurring: boolean) => void;
  initialRide?: Ride;
  initialRecurringRide?: RecurringRide;
  vehicles?: Vehicle[];
  isVehiclesLoading?: boolean;
  vehicleError?: string;
  isSubmitting: boolean;
  submitError: string;
  onSubmit: (values: RideFormSubmitValues) => Promise<void> | void;
  onCancel?: () => void;
}

function formatSummaryDateTime(parts: DateTimeParts): string {
  if (!parts.date) return 'Not specified';
  return `${parts.date} · ${parts.hour}:${parts.minute} ${parts.period}`;
}

export default function RideForm({
  mode,
  isRecurring = false,
  onRecurringChange,
  initialRide,
  initialRecurringRide,
  vehicles = [],
  isVehiclesLoading = false,
  vehicleError = '',
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: RideFormProps) {
  const navigate = useNavigate();
  const isCreate = mode === 'create';
  const showRecurring = isRecurring;
  const today = getTodayLocalDate();

  // Locations
  const [origin, setOrigin] = useState<RideLocation | null>(
    initialRecurringRide?.origin ?? initialRide?.origin ?? null,
  );
  const [destination, setDestination] = useState<RideLocation | null>(
    initialRecurringRide?.destination ?? initialRide?.destination ?? null,
  );
  const [stops, setStops] = useState<(RideLocation | null)[]>(
    initialRecurringRide?.stops ?? initialRide?.stops ?? [],
  );

  // One-time schedule
  const [departure, setDeparture] = useState<DateTimeParts>(() =>
    isoToDateTimeParts(initialRide?.departureTime, {
      date: today,
      hour: '08',
      minute: '00',
      period: 'AM',
    }),
  );

  const [estimatedArrival, setEstimatedArrival] = useState<DateTimeParts>(() =>
    isoToDateTimeParts(initialRide?.estimatedArrivalTime, {
      date: '',
      hour: '12',
      minute: '00',
      period: 'PM',
    }),
  );

  // Recurring schedule
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    initialRecurringRide?.daysOfWeek ?? [1, 2, 3, 4, 5],
  );
  const [recurringDepartureTime, setRecurringDepartureTime] = useState<string>(
    initialRecurringRide?.departureTime ?? '08:30',
  );
  const [startDate, setStartDate] = useState<string>(
    initialRecurringRide?.startDate
      ? initialRecurringRide.startDate.slice(0, 10)
      : today,
  );
  const [endDate, setEndDate] = useState<string>(
    initialRecurringRide?.endDate
      ? initialRecurringRide.endDate.slice(0, 10)
      : '',
  );

  // Seats, Price & Vehicle
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialRecurringRide?.vehicleId ??
      initialRide?.vehicleId ??
      vehicles[0]?.id ??
      '',
  );
  const [seatsOffered, setSeatsOffered] = useState<number>(
    initialRecurringRide?.totalSeats ?? initialRide?.totalSeats ?? 1,
  );
  const [pricePerSeat, setPricePerSeat] = useState<number>(
    initialRecurringRide?.pricePerSeat ?? initialRide?.pricePerSeat ?? 350,
  );

  // Preferences
  const [smoking, setSmoking] = useState<
    NonNullable<RidePreferences['smoking']>
  >(
    initialRecurringRide?.preferences?.smoking ??
      initialRide?.preferences?.smoking ??
      'non-smoking',
  );
  const [pets, setPets] = useState<NonNullable<RidePreferences['pets']>>(
    initialRecurringRide?.preferences?.pets ??
      initialRide?.preferences?.pets ??
      'not-allowed',
  );
  const [seatingComfort, setSeatingComfort] = useState<
    NonNullable<RidePreferences['seatingComfort']>
  >(
    initialRecurringRide?.preferences?.seatingComfort ??
      initialRide?.preferences?.seatingComfort ??
      'no-preference',
  );
  const [climateControl, setClimateControl] = useState<
    NonNullable<RidePreferences['climateControl']>
  >(
    initialRecurringRide?.preferences?.climateControl ??
      initialRide?.preferences?.climateControl ??
      'ac-preferred',
  );

  // Pickup instructions
  const [pickupInstructions, setPickupInstructions] = useState<string>(
    initialRecurringRide?.pickupInstructions ??
      initialRide?.pickupInstructions ??
      '',
  );
  const [validationError, setValidationError] = useState('');

  const effectiveVehicleId = selectedVehicleId || vehicles[0]?.id || '';
  const selectedVehicle = vehicles.find((v) => v.id === effectiveVehicleId);
  const maxPassengerSeats = Math.max(
    1,
    (selectedVehicle?.seatCapacity ?? 2) - 1,
  );

  const handleAddStop = () => {
    if (stops.length >= 10) {
      setValidationError('You can add a maximum of 10 intermediate stops.');
      return;
    }
    setStops((prev) => [...prev, null]);
  };

  const handleStopSelect = (index: number, location: RideLocation | null) => {
    setStops((prev) =>
      prev.map((stop, idx) => (idx === index ? location : stop)),
    );
  };

  const handleRemoveStop = (index: number) => {
    setStops((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError('');

    if (!origin) {
      setValidationError('Please select your pickup location.');
      return;
    }

    if (!destination) {
      setValidationError('Please select your destination.');
      return;
    }

    if (isCreate && !effectiveVehicleId) {
      setValidationError('Please select an approved vehicle.');
      return;
    }

    if (isCreate && seatsOffered < 1) {
      setValidationError('You must offer at least one passenger seat.');
      return;
    }

    if (isCreate && selectedVehicle && seatsOffered > maxPassengerSeats) {
      setValidationError(
        'Passenger seats cannot exceed your vehicle capacity minus the driver seat.',
      );
      return;
    }

    if (!Number.isFinite(pricePerSeat) || pricePerSeat < 0) {
      setValidationError('Please enter a valid price per seat.');
      return;
    }

    const validStops = stops.filter(
      (stop): stop is RideLocation => stop !== null,
    );

    const allLocations = [origin, ...validStops, destination];
    const hasDuplicates = allLocations.some(
      (loc, idx) =>
        allLocations.findIndex((item) => item.placeId === loc.placeId) !== idx,
    );

    if (hasDuplicates) {
      setValidationError(
        'Pickup, destination, and intermediate stops must be different.',
      );
      return;
    }

    if (showRecurring) {
      if (daysOfWeek.length === 0) {
        setValidationError('Please select at least one operating day.');
        return;
      }
      if (!recurringDepartureTime) {
        setValidationError('Please select a departure time.');
        return;
      }
      if (endDate && startDate && endDate < startDate) {
        setValidationError('End date cannot be earlier than start date.');
        return;
      }

      await onSubmit({
        vehicleId: effectiveVehicleId,
        origin,
        destination,
        stops: validStops,
        departureTime: recurringDepartureTime,
        totalSeats: seatsOffered,
        pricePerSeat,
        preferences: { smoking, pets, seatingComfort, climateControl },
        pickupInstructions: pickupInstructions.trim(),
        recurringSchedule: {
          daysOfWeek,
          departureTime: recurringDepartureTime,
          startDate,
          endDate,
        },
      });
      return;
    }

    const departureDateTime = partsToDate(departure);
    if (!departureDateTime || departureDateTime <= new Date()) {
      setValidationError('Please select a future departure date and time.');
      return;
    }

    let arrivalIso: string | undefined;
    if (estimatedArrival.date) {
      const arrivalDateTime = partsToDate(estimatedArrival);
      if (!arrivalDateTime || arrivalDateTime <= departureDateTime) {
        setValidationError(
          'Estimated arrival date and time must be after departure time.',
        );
        return;
      }
      arrivalIso = arrivalDateTime.toISOString();
    }

    await onSubmit({
      vehicleId: effectiveVehicleId,
      origin,
      destination,
      stops: validStops,
      departureTime: departureDateTime.toISOString(),
      ...(arrivalIso && { estimatedArrivalTime: arrivalIso }),
      totalSeats: seatsOffered,
      pricePerSeat,
      preferences: { smoking, pets, seatingComfort, climateControl },
      pickupInstructions: pickupInstructions.trim(),
    });
  };

  const displayError = validationError || submitError;
  const validStopCount = stops.filter((stop) => stop !== null).length;

  const summarySeatsLabel = isCreate
    ? 'Passenger Seats'
    : showRecurring
      ? 'Seat Capacity'
      : 'Available Seats';

  const summarySeatsValue = isCreate
    ? seatsOffered
    : showRecurring
      ? (initialRecurringRide?.totalSeats ?? seatsOffered)
      : (initialRide?.availableSeats ?? 0);

  return (
    <form
      onSubmit={handleFormSubmit}
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Left Column */}
      <div className="space-y-6 lg:col-span-8">
        {/* 1. Locations */}
        <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-[#252e3e] pb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
              1
            </span>
            <h2 className="text-sm font-bold text-white">Route Details</h2>
          </div>

          <div className="space-y-4">
            <LocationPicker
              label="ORIGIN (LEAVING FROM)"
              placeholder="Search pickup location"
              value={origin}
              onSelect={setOrigin}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                  INTERMEDIATE STOPS
                </label>

                <button
                  type="button"
                  onClick={handleAddStop}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8b78ff]/30 bg-[#8b78ff]/10 px-3 py-1.5 text-[10px] font-semibold text-[#b6a8ff] transition hover:bg-[#8b78ff]/20"
                >
                  <Plus size={13} />
                  Add Stop
                </button>
              </div>

              {stops.map((stop, index) => (
                <div key={index} className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <LocationPicker
                      label={`STOP ${index + 1}`}
                      placeholder="Search intermediate stop"
                      value={stop}
                      onSelect={(location) => handleStopSelect(index, location)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveStop(index)}
                    aria-label={`Remove stop ${index + 1}`}
                    className="mt-7 cursor-pointer rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-red-400 transition hover:bg-red-500/20"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}

              {stops.length === 0 && (
                <p className="text-[11px] text-[#657086]">
                  No intermediate stops added.
                </p>
              )}
            </div>

            <LocationPicker
              label="DESTINATION (GOING TO)"
              placeholder="Search destination"
              value={destination}
              onSelect={setDestination}
            />
          </div>
        </section>

        {/* 2. When are you travelling? */}
        <RideScheduleSection
          isCreate={isCreate}
          isRecurring={isRecurring}
          onRecurringChange={onRecurringChange}
          today={today}
          departure={departure}
          onDepartureChange={setDeparture}
          estimatedArrival={estimatedArrival}
          onEstimatedArrivalChange={setEstimatedArrival}
          daysOfWeek={daysOfWeek}
          onDaysChange={setDaysOfWeek}
          recurringDepartureTime={recurringDepartureTime}
          onRecurringDepartureTimeChange={setRecurringDepartureTime}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
        />

        {/* 3. Seats & Price */}
        <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-[#252e3e] pb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
              3
            </span>
            <h2 className="text-sm font-bold text-white">
              {isCreate ? 'Seats & Price' : 'Price Details'}
            </h2>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${isCreate ? 'sm:grid-cols-2' : ''}`}
          >
            {isCreate && (
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                  Available Passenger Seats *
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSeatsOffered(Math.max(1, seatsOffered - 1))
                    }
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#252e3e] bg-[#080b12] text-white hover:bg-[#1b2230]"
                  >
                    -
                  </button>

                  <span className="flex-1 rounded-xl border border-[#252e3e] bg-[#080b12] py-2.5 text-center font-mono text-xs font-bold text-white">
                    {seatsOffered}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setSeatsOffered((prev) =>
                        Math.min(prev + 1, maxPassengerSeats),
                      )
                    }
                    disabled={seatsOffered >= maxPassengerSeats}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#252e3e] bg-[#080b12] text-white hover:bg-[#1b2230] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <p className="mt-1 text-[10px] text-[#657086]">
                  Max {maxPassengerSeats} passenger seat(s) for selected
                  vehicle.
                </p>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Price per Seat (₹) *
              </label>

              <div className="relative">
                <IndianRupee
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#36e0c0]"
                />

                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={pricePerSeat}
                  onChange={(event) =>
                    setPricePerSeat(Number(event.target.value))
                  }
                  required
                  className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-[#8b78ff]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Vehicle Selection (Create Mode Only) */}
        {isCreate && (
          <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#252e3e] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
                  4
                </span>
                <h2 className="text-sm font-bold text-white">
                  Choose your vehicle
                </h2>
              </div>

              <span className="flex items-center gap-1 rounded-full bg-[#36e0c0]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#36e0c0]">
                <CheckCircle2 size={11} />
                Approved Vehicles
              </span>
            </div>

            {isVehiclesLoading ? (
              <div className="py-6 text-center text-xs text-gray-400">
                Loading your vehicles...
              </div>
            ) : vehicleError ? (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-xs text-red-300">
                {vehicleError}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="space-y-2 p-4 text-center text-xs text-gray-400">
                <p>No approved vehicles found.</p>
                <button
                  type="button"
                  onClick={() => navigate('/vehicles/add')}
                  className="cursor-pointer text-[#8b78ff] underline"
                >
                  Add a vehicle first
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {vehicles.map((vehicle) => {
                  const isSelected = effectiveVehicleId === vehicle.id;

                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(vehicle.id);
                        setSeatsOffered((prev) =>
                          Math.min(prev, Math.max(1, vehicle.seatCapacity - 1)),
                        );
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-[#8b78ff] bg-[#8b78ff]/10 shadow-md'
                          : 'border-[#252e3e] bg-[#080b12] hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-12 items-center justify-center rounded-lg bg-[#1b2230] text-gray-300">
                          <Car size={20} />
                        </div>

                        <div>
                          <p className="text-xs font-bold text-white">
                            {vehicle.brand} {vehicle.model} ({vehicle.year})
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#929bad]">
                            {vehicle.registrationNumber} ·{' '}
                            {vehicle.seatCapacity} Total Seats
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#36e0c0]/10 px-2.5 py-1 text-[10px] font-semibold text-[#36e0c0]">
                        <CheckCircle2 size={11} />
                        Approved
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Preferences */}
        <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-[#252e3e] pb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
              {isCreate ? 5 : 4}
            </span>
            <h2 className="text-sm font-bold text-white">
              Passenger Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Smoking
              </label>
              <select
                value={smoking}
                onChange={(event) =>
                  setSmoking(
                    event.target.value as NonNullable<
                      RidePreferences['smoking']
                    >,
                  )
                }
                className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff]"
              >
                <option value="non-smoking">Non-smoking</option>
                <option value="smoking-allowed">Smoking allowed</option>
                <option value="no-preference">No preference</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Pets
              </label>
              <select
                value={pets}
                onChange={(event) =>
                  setPets(
                    event.target.value as NonNullable<RidePreferences['pets']>,
                  )
                }
                className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff]"
              >
                <option value="allowed">Pets allowed</option>
                <option value="not-allowed">Pets not allowed</option>
                <option value="no-preference">No preference</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Seating Comfort
              </label>
              <select
                value={seatingComfort}
                onChange={(event) =>
                  setSeatingComfort(
                    event.target.value as NonNullable<
                      RidePreferences['seatingComfort']
                    >,
                  )
                }
                className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff]"
              >
                <option value="no-preference">No preference</option>
                <option value="window">Window</option>
                <option value="middle">Middle</option>
                <option value="aisle">Aisle</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#929bad]">
                Climate Control
              </label>
              <select
                value={climateControl}
                onChange={(event) =>
                  setClimateControl(
                    event.target.value as NonNullable<
                      RidePreferences['climateControl']
                    >,
                  )
                }
                className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] px-3 py-2.5 text-xs text-white outline-none focus:border-[#8b78ff]"
              >
                <option value="ac-preferred">AC preferred</option>
                <option value="non-ac-preferred">Non-AC preferred</option>
                <option value="no-preference">No preference</option>
              </select>
            </div>
          </div>
        </section>

        {/* Pickup Instructions */}
        <section className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-[#252e3e] pb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
              {isCreate ? 6 : 5}
            </span>
            <h2 className="text-sm font-bold text-white">
              Pickup Instructions
            </h2>
          </div>

          <textarea
            rows={3}
            value={pickupInstructions}
            onChange={(event) => setPickupInstructions(event.target.value)}
            placeholder="Describe your pickup landmark or any helpful instructions for passengers..."
            className="w-full rounded-xl border border-[#252e3e] bg-[#080b12] p-3 text-xs text-white outline-none focus:border-[#8b78ff]"
          />
        </section>
      </div>

      {/* Right Column: Ride Summary */}
      <aside className="sticky top-24 space-y-4 lg:col-span-4">
        <div className="space-y-4 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#252e3e] pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {showRecurring ? 'Schedule Summary' : 'Ride Summary'}
            </h3>
            <span className="font-mono text-[10px] text-[#36e0c0]">
              {showRecurring
                ? isCreate
                  ? 'RECURRING'
                  : 'EDIT SCHEDULE'
                : isCreate
                  ? 'NEW RIDE'
                  : 'EDIT RIDE'}
            </span>
          </div>

          <div className="space-y-2 rounded-xl border border-[#252e3e] bg-[#080b12] p-3.5">
            <p className="text-xs font-bold text-white">
              {origin?.name ?? 'Pickup'}{' '}
              <span className="text-[#8b78ff]">→</span>{' '}
              {destination?.name ?? 'Destination'}
            </p>
            <p className="text-[10px] text-[#929bad]">
              {validStopCount} intermediate stop
              {validStopCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            {showRecurring ? (
              <>
                <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
                  <span className="text-[#929bad]">Days</span>
                  <span className="font-medium text-white">
                    {daysOfWeek.length > 0
                      ? formatDaysShort(daysOfWeek)
                      : 'Select days'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
                  <span className="text-[#929bad]">Departure</span>
                  <span className="font-medium text-white">
                    {formatTime12h(recurringDepartureTime)} IST
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
                  <span className="text-[#929bad]">Departure</span>
                  <span className="font-medium text-white">
                    {formatSummaryDateTime(departure)}
                  </span>
                </div>

                <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
                  <span className="text-[#929bad]">Est. Arrival</span>
                  <span className="font-medium text-white">
                    {formatSummaryDateTime(estimatedArrival)}
                  </span>
                </div>
              </>
            )}

            <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
              <span className="text-[#929bad]">{summarySeatsLabel}</span>
              <span className="font-medium text-white">
                {summarySeatsValue} seat(s)
              </span>
            </div>

            {isCreate && (
              <div className="flex justify-between border-b border-[#252e3e]/50 pb-2">
                <span className="text-[#929bad]">Vehicle</span>
                <span className="font-medium text-white">
                  {selectedVehicle
                    ? `${selectedVehicle.brand} ${selectedVehicle.model}`
                    : 'Select vehicle'}
                </span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-[#929bad]">Price per Seat</span>
              <span className="font-semibold text-[#36e0c0]">
                ₹{pricePerSeat}
              </span>
            </div>
          </div>

          {isCreate && (
            <div className="rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#b6a8ff]">
                TOTAL PASSENGER CONTRIBUTION
              </p>
              <p className="mt-1 flex items-center text-2xl font-black text-white">
                <IndianRupee size={20} />
                {pricePerSeat * seatsOffered}
              </p>
              <p className="mt-0.5 text-[10px] text-[#929bad]">
                {seatsOffered} passenger seat(s) × ₹{pricePerSeat} per seat
              </p>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300"
            >
              {displayError}
            </div>
          )}

          <button
            type="submit"
            disabled={
              isSubmitting ||
              (isCreate && (isVehiclesLoading || vehicles.length === 0))
            }
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#8b78ff] to-[#ec4899] px-6 py-3.5 text-xs font-semibold text-white shadow-xl transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? showRecurring
                ? isCreate
                  ? 'Creating Schedule...'
                  : 'Updating Schedule...'
                : isCreate
                  ? 'Publishing Ride...'
                  : 'Updating Ride...'
              : showRecurring
                ? isCreate
                  ? 'Create Recurring Schedule'
                  : 'Save Schedule Changes'
                : isCreate
                  ? '🚀 Publish Ride'
                  : 'Save Changes'}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="w-full cursor-pointer rounded-xl border border-[#252e3e] px-6 py-3 text-xs font-semibold text-[#929bad] transition hover:bg-[#1b2230] hover:text-white"
            >
              Cancel
            </button>
          )}
        </div>
      </aside>
    </form>
  );
}
