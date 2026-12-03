import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';

import { RedisService } from '../../../../infrastructure/redis/redis.service';
import {
  GENERATE_UPCOMING_RIDES_USE_CASE,
  type IGenerateUpcomingRidesUseCase,
} from '../../application/interfaces/generate-upcoming-rides.use-case.interface';
import { RECURRING_RIDE_CONSTANTS } from '../../domain/constants/recurring-ride.constants';

@Injectable()
export class GenerateRecurringRidesJob {
  private readonly _logger = new Logger(GenerateRecurringRidesJob.name);
  constructor(
    @Inject(GENERATE_UPCOMING_RIDES_USE_CASE)
    private readonly _generateUpcomingRideUseCase: IGenerateUpcomingRidesUseCase,
    private readonly _redisService: RedisService,
  ) {}

  @Cron('5 0 * * *', {
    name: 'genereate-recurring-rides',
    timeZone: RECURRING_RIDE_CONSTANTS.DEFAULT_TIMEZONE,
  })
  async handleDailyGeneration(): Promise<void> {
    const lockKey = RECURRING_RIDE_CONSTANTS.CRON_LOCK_KEY;
    const lockTtl = RECURRING_RIDE_CONSTANTS.CRON_LOCK_TTL_SECONDS;

    const lockAcquired = await this._acquireLock(lockKey, lockTtl);
    if (!lockAcquired) {
      this._logger.log(
        'Recurring ride generation skipped: another instance holds the lock.',
      );
      return;
    }

    try {
      this._logger.log('Starting daily recurring ride generation...');
      const result =
        await this._generateUpcomingRideUseCase.generateAllActive();
      this._logger.log(
        `Recurring ride generation finished: schedules=${result.schedulesProcessed}, ridesCreated=${result.ridesCreated}, autoBookings=${result.autoBookingsCreated}`,
      );
    } catch (error) {
      this._logger.error(
        'Unexpected error during daily recurring ride generation.',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      await this._releaseLock(lockKey);
    }
  }
  private async _acquireLock(
    key: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    try {
      return await this._redisService.setIfNotExists(key, '1', ttlSeconds);
    } catch (error) {
      this._logger.error(
        'Failed to acquire Redis lock for recurring ride cron.',
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }

  private async _releaseLock(key: string): Promise<void> {
    try {
      await this._redisService.delete(key);
    } catch (error) {
      this._logger.warn(
        `Failed to release Redis lock ${key}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
