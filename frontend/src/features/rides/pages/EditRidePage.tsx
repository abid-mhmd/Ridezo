import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { getRideDetails, updateRide } from '../api/ride.api';
import type { Ride } from '../types/ride.types';
import RideForm, { type RideFormSubmitValues } from '../components/RideForm';

export default function EditRidePage() {
  const navigate = useNavigate();
  const { rideId } = useParams<{ rideId: string }>();

  const [ride, setRide] = useState<Ride | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchRide = async () => {
      if (!rideId) {
        setError('Invalid ride ID.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');

        const data = await getRideDetails(rideId);

        if (!isMounted) return;

        if (data.status !== 'scheduled') {
          setError('Only scheduled rides can be edited.');
          return;
        }

        setRide(data);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load ride details.',
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void fetchRide();

    return () => {
      isMounted = false;
    };
  }, [rideId]);

  const handleUpdateRide = async (values: RideFormSubmitValues) => {
    if (!rideId) return;

    setError('');

    try {
      setIsSubmitting(true);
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
          : 'Unable to update ride. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center text-gray-300">
        <Loader2 className="mr-2 animate-spin" size={20} />
        Loading ride details...
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-[#111722] p-8 text-center">
        <p className="text-sm text-red-400">{error || 'Ride not found.'}</p>

        <button
          type="button"
          onClick={() => navigate('/my-rides')}
          className="mt-5 cursor-pointer rounded-xl bg-[#8b78ff] px-5 py-2.5 text-xs font-semibold text-white"
        >
          Back to My Rides
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20 font-sans text-gray-100">
      <button
        type="button"
        onClick={() => navigate('/my-rides')}
        className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#929bad] transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to My Rides
      </button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Edit Your Ride
        </h1>
        <p className="mt-1 text-xs text-[#929bad]">
          Update your route, schedule, price, and passenger preferences.
        </p>
      </div>

      <div className="rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-4">
        <p className="text-xs text-[#c7cddd]">
          You are editing a scheduled ride. Your vehicle and passenger seat
          capacity cannot be changed.
        </p>
      </div>

      <RideForm
        mode="edit"
        initialRide={ride}
        isSubmitting={isSubmitting}
        submitError={error}
        onSubmit={handleUpdateRide}
        onCancel={() => navigate('/my-rides')}
      />
    </div>
  );
}
