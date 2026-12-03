import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';

import { getMyVehicles } from '../../vehicles/api/vehicle.api';
import type { Vehicle } from '../../vehicles/types/vehicle.types';
import { getMyProfile } from '../../user/api/profile.api';
import type { UserProfile } from '../../user/types/profile.type';
import IdentityVerificationModal from '../../identity-verification/components/IdentityVerificationModal';
import { useOfferRideGate } from '../../identity-verification/hooks/useOfferRideGate';
import type { IdentityVerificationInfo } from '../../identity-verification/types/identity-verification.types';
import { createRecurringRide } from '../../recurring-rides/api/recurring-ride.api';
import { createRide } from '../api/ride.api';
import RideForm, { type RideFormSubmitValues } from '../components/RideForm';

export default function CreateRidePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [isRecurring, setIsRecurring] = useState(
    () => searchParams.get('mode') === 'recurring',
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [vehicleError, setVehicleError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleModeChange = (recurring: boolean) => {
    setIsRecurring(recurring);
    setError('');
    if (recurring) {
      setSearchParams({ mode: 'recurring' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const handleSyncVerification = (info: IdentityVerificationInfo) => {
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            idVerified: info.status === 'verified',
            identityVerification: info,
          }
        : prev,
    );
  };

  const verificationGate = useOfferRideGate(
    profile?.identityVerification ??
      (profile
        ? {
            status: profile.idVerified ? 'verified' : 'not_started',
            documentType: null,
            maskedDocumentNumber: null,
            expiryDate: null,
            rejectionReason: null,
            submittedAt: null,
            verifiedAt: null,
          }
        : null),
    handleSyncVerification,
  );

  useEffect(() => {
    let isMounted = true;

    const loadPageData = async () => {
      try {
        setIsLoading(true);
        setVehicleError('');

        const [userProfile, data] = await Promise.all([
          getMyProfile().catch(() => null),
          getMyVehicles(),
        ]);

        if (!isMounted) return;

        if (userProfile) setProfile(userProfile);

        const eligibleVehicles = data.filter(
          (vehicle) =>
            vehicle.isActive && vehicle.verificationStatus === 'approved',
        );
        setVehicles(eligibleVehicles);
      } catch (err) {
        if (!isMounted) return;
        setVehicleError(
          err instanceof Error ? err.message : 'Unable to load your vehicles.',
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadPageData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handlePublishRide = async (values: RideFormSubmitValues) => {
    setError('');

    if (profile && !verificationGate.isVerified) {
      verificationGate.openModal();
      return;
    }

    try {
      setIsSubmitting(true);

      if (isRecurring && values.recurringSchedule) {
        const result = await createRecurringRide({
          vehicleId: values.vehicleId,
          origin: values.origin,
          destination: values.destination,
          stops: values.stops,
          daysOfWeek: values.recurringSchedule.daysOfWeek,
          departureTime: values.recurringSchedule.departureTime,
          ...(values.recurringSchedule.startDate && {
            startDate: values.recurringSchedule.startDate,
          }),
          endDate: values.recurringSchedule.endDate || null,
          totalSeats: values.totalSeats,
          pricePerSeat: values.pricePerSeat,
          preferences: values.preferences,
          ...(values.pickupInstructions && {
            pickupInstructions: values.pickupInstructions,
          }),
        });
        navigate(`/recurring-rides/${result.schedule.id}`);
        return;
      }

      await createRide({
        vehicleId: values.vehicleId,
        origin: values.origin,
        destination: values.destination,
        stops: values.stops,
        departureTime: values.departureTime,
        ...(values.estimatedArrivalTime && {
          estimatedArrivalTime: values.estimatedArrivalTime,
        }),
        totalSeats: values.totalSeats,
        pricePerSeat: values.pricePerSeat,
        preferences: values.preferences,
        ...(values.pickupInstructions && {
          pickupInstructions: values.pickupInstructions,
        }),
      });
      navigate('/my-rides');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to publish your ride. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20 font-sans text-gray-100">
      <IdentityVerificationModal
        isOpen={verificationGate.isModalOpen}
        currentVerification={profile?.identityVerification}
        onClose={verificationGate.closeModal}
        onVerified={(info) => {
          handleSyncVerification(info);
          verificationGate.closeModal();
        }}
        onStatusUpdated={handleSyncVerification}
      />

      <button
        type="button"
        onClick={() => navigate('/dashboard')}
        className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#929bad] transition hover:text-white"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {isRecurring ? 'Create Recurring Ride' : 'Offer a Ride'}
          </h1>
          <p className="mt-1 text-xs text-[#929bad]">
            {isRecurring
              ? 'Set your weekly commute once and Ridezo will auto-publish upcoming rides 7 days ahead.'
              : 'Share your journey and give others a convenient way to travel with you.'}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[#8b78ff]/30 bg-[#8b78ff]/10 p-3.5">
        <Sparkles size={16} className="mt-0.5 shrink-0 text-[#b6a8ff]" />
        <p className="text-xs leading-relaxed text-[#c7cddd]">
          <strong className="font-medium text-white">Ridezo Community:</strong>{' '}
          {isRecurring
            ? 'Recurring schedules automatically create normal bookable rides and let approved regular commuters reserve seats automatically.'
            : 'Share your journey, choose your vehicle, set available seats, and define your travel preferences.'}
        </p>
      </div>

      <RideForm
        mode="create"
        isRecurring={isRecurring}
        onRecurringChange={handleModeChange}
        vehicles={vehicles}
        isVehiclesLoading={isLoading}
        vehicleError={vehicleError}
        isSubmitting={isSubmitting}
        submitError={error}
        onSubmit={handlePublishRide}
      />
    </div>
  );
}
