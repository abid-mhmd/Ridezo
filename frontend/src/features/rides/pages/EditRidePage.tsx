import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';

import {
  getRecurringRideDetails,
  updateRecurringRide,
} from '../../recurring-rides/api/recurring-ride.api';
import type { RecurringRide } from '../../recurring-rides/types/recurring-ride.types';
import { getRideDetails, updateRide } from '../api/ride.api';
import type { Ride } from '../types/ride.types';
import RideForm, { type RideFormSubmitValues } from '../components/RideForm';

export default function EditRidePage() {
  const navigate = useNavigate();
  const { rideId, scheduleId } = useParams<{
    rideId?: string;
    scheduleId?: string;
  }>();

  const isRecurringEdit = Boolean(scheduleId);
  const backPath = isRecurringEdit ? '/recurring-rides' : '/my-rides';

  const [ride, setRide] = useState<Ride | null>(null);
  const [schedule, setSchedule] = useState<RecurringRide | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadTarget = async () => {
      if (!rideId && !scheduleId) {
        setError('Invalid ID.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');

        if (scheduleId) {
          const details = await getRecurringRideDetails(scheduleId);
          if (!isMounted) return;

          if (details.schedule.status === 'cancelled') {
            setError('Cancelled recurring schedules cannot be edited.');
            return;
          }

          setSchedule(details.schedule);
          return;
        }

        const data = await getRideDetails(rideId!);
        if (!isMounted) return;

        if (data.status !== 'scheduled') {
          setError('Only scheduled rides can be edited.');
          return;
        }

        setRide(data);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load details.',
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadTarget();

    return () => {
      isMounted = false;
    };
  }, [rideId, scheduleId]);

  const handleUpdate = async (values: RideFormSubmitValues) => {
    setError('');

    try {
      setIsSubmitting(true);

      if (scheduleId && values.recurringSchedule) {
        await updateRecurringRide(scheduleId, {
          origin: values.origin,
          destination: values.destination,
          stops: values.stops,
          daysOfWeek: values.recurringSchedule.daysOfWeek,
          departureTime: values.recurringSchedule.departureTime,
          ...(values.recurringSchedule.startDate && {
            startDate: values.recurringSchedule.startDate,
          }),
          endDate: values.recurringSchedule.endDate || null,
          pricePerSeat: values.pricePerSeat,
          preferences: values.preferences,
          pickupInstructions: values.pickupInstructions ?? '',
        });

        navigate(`/recurring-rides/${scheduleId}`);
        return;
      }

      if (!rideId) return;

      await updateRide(rideId, {
        origin: values.origin,
        destination: values.destination,
        stops: values.stops,
        departureTime: values.departureTime,
        ...(values.estimatedArrivalTime && {
          estimatedArrivalTime: values.estimatedArrivalTime,
        }),
        pricePerSeat: values.pricePerSeat,
        preferences: values.preferences,
        pickupInstructions: values.pickupInstructions ?? '',
      });

      navigate('/my-rides', {
        state: { message: 'Ride updated successfully.' },
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save changes. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center text-gray-300">
        <Loader2 className="mr-2 animate-spin" size={20} />
        Loading {isRecurringEdit ? 'schedule' : 'ride'} details...
      </div>
    );
  }

  if (isRecurringEdit ? !schedule : !ride) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-[#111722] p-8 text-center">
        <p className="text-sm text-red-400">
          {error ||
            (isRecurringEdit ? 'Schedule not found.' : 'Ride not found.')}
        </p>

        <button
          type="button"
          onClick={() => navigate(backPath)}
          className="mt-5 cursor-pointer rounded-xl bg-[#8b78ff] px-5 py-2.5 text-xs font-semibold text-white"
        >
          Back to {isRecurringEdit ? 'Recurring Rides' : 'My Rides'}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20 font-sans text-gray-100">
      <button
        type="button"
        onClick={() => navigate(backPath)}
        className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#929bad] transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to {isRecurringEdit ? 'Recurring Rides' : 'My Rides'}
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {isRecurringEdit ? 'Edit Recurring Schedule' : 'Edit Your Ride'}
        </h1>
        <p className="mt-1 text-xs text-[#929bad]">
          {isRecurringEdit
            ? 'Update your weekly route, operating days, fare, and preferences. Price and preference changes sync to upcoming rides.'
            : 'Update your route, schedule, price, and passenger preferences.'}
        </p>
      </div>

      <div className="rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-4">
        <p className="text-xs text-[#c7cddd]">
          {isRecurringEdit
            ? 'You are editing an active recurring schedule. Vehicle and seat capacity cannot be changed.'
            : 'You are editing a scheduled ride. Your vehicle and passenger seat capacity cannot be changed.'}
        </p>
      </div>

      <RideForm
        mode="edit"
        isRecurring={isRecurringEdit}
        initialRide={ride ?? undefined}
        initialRecurringRide={schedule ?? undefined}
        isSubmitting={isSubmitting}
        submitError={error}
        onSubmit={handleUpdate}
        onCancel={() => navigate(backPath)}
      />
    </div>
  );
}
