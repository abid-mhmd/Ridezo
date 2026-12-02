import RecurringScheduleFields from '../../recurring-rides/components/RecurringScheduleFields';
import RideTypeToggle from '../../recurring-rides/components/RideTypeToggle';
import DateTimeSelector from './DateTimeSelector';
import type { DateTimeParts } from '../utils/date-time.utils';

interface RideScheduleSectionProps {
  isCreate: boolean;
  isRecurring: boolean;
  onRecurringChange?: (isRecurring: boolean) => void;
  today: string;
  departure: DateTimeParts;
  onDepartureChange: (value: DateTimeParts) => void;
  estimatedArrival: DateTimeParts;
  onEstimatedArrivalChange: (value: DateTimeParts) => void;
  daysOfWeek: number[];
  onDaysChange: (days: number[]) => void;
  recurringDepartureTime: string;
  onRecurringDepartureTimeChange: (time: string) => void;
  startDate: string;
  onStartDateChange: (date: string) => void;
  endDate: string;
  onEndDateChange: (date: string) => void;
}

export default function RideScheduleSection({
  isCreate,
  isRecurring,
  onRecurringChange,
  today,
  departure,
  onDepartureChange,
  estimatedArrival,
  onEstimatedArrivalChange,
  daysOfWeek,
  onDaysChange,
  recurringDepartureTime,
  onRecurringDepartureTimeChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
}: RideScheduleSectionProps) {
  const showRecurring = isCreate && isRecurring;

  return (
    <section className="space-y-5 rounded-2xl border border-[#252e3e] bg-[#111722] p-5 shadow-xl sm:p-6">
      <div className="flex items-center justify-between gap-2 border-b border-[#252e3e] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#8b78ff]/15 text-xs font-bold text-[#b6a8ff]">
            2
          </span>
          <h2 className="text-sm font-bold text-white">
            When are you travelling?
          </h2>
        </div>

        {isCreate && (
          <span className="rounded-full border border-[#2b3446] bg-[#161b27] px-2.5 py-0.5 text-[10px] font-medium text-[#929bad]">
            {showRecurring ? 'Recurring Schedule' : 'One-Time Ride'}
          </span>
        )}
      </div>

      {isCreate && onRecurringChange && (
        <RideTypeToggle
          isRecurring={isRecurring}
          onChange={onRecurringChange}
        />
      )}

      {showRecurring ? (
        <RecurringScheduleFields
          daysOfWeek={daysOfWeek}
          departureTime={recurringDepartureTime}
          startDate={startDate}
          endDate={endDate}
          onDaysChange={onDaysChange}
          onDepartureTimeChange={onRecurringDepartureTimeChange}
          onStartDateChange={onStartDateChange}
          onEndDateChange={onEndDateChange}
        />
      ) : (
        <>
          <DateTimeSelector
            dateLabel="Date of Travel *"
            timeLabel="Departure Time *"
            value={departure}
            minDate={today}
            required
            onChange={onDepartureChange}
          />

          <div className="border-t border-[#252e3e]/60 pt-4">
            <DateTimeSelector
              dateLabel="Estimated Arrival Date (Optional)"
              timeLabel="Estimated Arrival Time"
              value={estimatedArrival}
              minDate={departure.date || today}
              onChange={onEstimatedArrivalChange}
              onClear={() =>
                onEstimatedArrivalChange({
                  date: '',
                  hour: '12',
                  minute: '00',
                  period: 'PM',
                })
              }
            />
          </div>

          <p className="text-[10px] text-[#657086]">
            Driver should aim to reach pickup point 5 mins early.
          </p>
        </>
      )}
    </section>
  );
}
