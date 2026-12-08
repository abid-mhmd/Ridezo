import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import type { ConfirmSafetyDto } from '../dto/confirm-safty.dto';

export const CONFIRM_SAFETY_USE_CASE = Symbol('CONFIRM_SAFETY_USE_CASE');

export interface IConfirmSafetyUseCase {
  execute(userId: string, dto: ConfirmSafetyDto): Promise<SafetyIncidentEntity>;
}
