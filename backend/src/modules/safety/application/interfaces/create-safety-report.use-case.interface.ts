import type { SafetyIncidentEntity } from '../../domain/entities/safety-incident.entity';
import type { CreateSafetyReportDto } from '../dto/create-safety-report.dto';

export const CREATE_SAFETY_REPORT_USE_CASE = Symbol(
  'CREATE_SAFETY_REPORT_USE_CASE',
);

export interface ICreateSafetyReportUseCase {
  execute(
    userId: string,
    dto: CreateSafetyReportDto,
  ): Promise<SafetyIncidentEntity>;
}
