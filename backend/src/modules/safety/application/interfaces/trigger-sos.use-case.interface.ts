import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import type { TriggerSosDto } from '../dto/trigger-sos.dto';

export const TRIGGER_SOS_USE_CASE = Symbol('TRIGGER_SOS_USE_CASE');

export interface ITriggerSosUseCase {
  execute(userId: string, dto: TriggerSosDto): Promise<SafetyIncidentEntity>;
}
