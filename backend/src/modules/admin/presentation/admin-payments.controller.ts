import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { API_ENDPOINTS } from '../../../common/constants/api-endpoints.constants';
import { API_MESSAGES } from '../../../common/constants/message.constants';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import { JwtAuthGuard } from '../../auth/presentation/guards/jwt-auth.guard';
import { AdminPaymentQueryDto } from '../application/dto/admin-payment-query.dto';
import { ProcessAdminRefundDto } from '../application/dto/process-admin-refund.dto';
import {
  GET_ADMIN_PAYMENT_DETAILS_USE_CASE,
  type IGetAdminPaymentDetailsUseCase,
} from '../application/interfaces/get-admin-payment-details.use-case.interface';
import {
  GET_ADMIN_PAYMENT_SUMMARY_USE_CASE,
  type IGetAdminPaymentSummaryUseCase,
} from '../application/interfaces/get-admin-payment-summary.use-case.interface';
import {
  LIST_ADMIN_PAYMENTS_USE_CASE,
  type IListAdminPaymentsUseCase,
} from '../application/interfaces/list-admin-payments.use-case.interface';
import {
  PROCESS_ADMIN_REFUND_USE_CASE,
  type IProcessAdminRefundUseCase,
} from '../application/interfaces/process-admin-refund.use-case.interface';
import type {
  AdminPaymentResponseDto,
  AdminPaymentSummaryResponseDto,
} from './dto/admin-payment-response.dto';
import { AdminRoleGuard } from './guards/admin-role.guard';
import { AdminPaymentMapper } from './mappers/admin-payment.mapper';

interface AdminRequest extends Request {
  user: { sub: string; email?: string; role?: string };
}

@Controller(API_ENDPOINTS.ADMIN.PAYMENTS)
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class AdminPaymentsController {
  constructor(
    @Inject(LIST_ADMIN_PAYMENTS_USE_CASE)
    private readonly _listAdminPaymentsUseCase: IListAdminPaymentsUseCase,

    @Inject(GET_ADMIN_PAYMENT_SUMMARY_USE_CASE)
    private readonly _getAdminPaymentSummaryUseCase: IGetAdminPaymentSummaryUseCase,

    @Inject(GET_ADMIN_PAYMENT_DETAILS_USE_CASE)
    private readonly _getAdminPaymentDetailsUseCase: IGetAdminPaymentDetailsUseCase,

    @Inject(PROCESS_ADMIN_REFUND_USE_CASE)
    private readonly _processAdminRefundUseCase: IProcessAdminRefundUseCase,
  ) {}

  @Get()
  async listPayments(
    @Query() query: AdminPaymentQueryDto,
  ): Promise<ApiResponse<AdminPaymentResponseDto[]>> {
    const result = await this._listAdminPaymentsUseCase.execute(query);

    return ApiResponseHelper.paginated(
      AdminPaymentMapper.toResponseList(result.items),
      result.pagination,
      API_MESSAGES.ADMIN.PAYMENTS_RETRIEVED_SUCCESS,
    );
  }

  @Get(API_ENDPOINTS.ADMIN.PAYMENT_SUMMARY)
  async getSummary(): Promise<ApiResponse<AdminPaymentSummaryResponseDto>> {
    const summary = await this._getAdminPaymentSummaryUseCase.execute();

    return ApiResponseHelper.success(
      summary,
      API_MESSAGES.ADMIN.PAYMENT_SUMMARY_RETRIEVED_SUCCESS,
    );
  }

  @Get(API_ENDPOINTS.ADMIN.PAYMENT_BY_ID)
  async getPaymentDetails(
    @Param('paymentId') paymentId: string,
  ): Promise<ApiResponse<AdminPaymentResponseDto>> {
    const item = await this._getAdminPaymentDetailsUseCase.execute(paymentId);

    return ApiResponseHelper.success(
      AdminPaymentMapper.toResponse(item),
      API_MESSAGES.ADMIN.PAYMENT_RETRIEVED_SUCCESS,
    );
  }

  @Patch(API_ENDPOINTS.ADMIN.PROCESS_PAYMENT_REFUND)
  async processRefund(
    @Req() req: AdminRequest,
    @Param('paymentId') paymentId: string,
    @Body() dto: ProcessAdminRefundDto,
  ): Promise<ApiResponse<AdminPaymentResponseDto>> {
    const item = await this._processAdminRefundUseCase.execute(
      req.user.sub,
      paymentId,
      dto,
    );

    return ApiResponseHelper.success(
      AdminPaymentMapper.toResponse(item),
      API_MESSAGES.ADMIN.PAYMENT_REFUND_PROCESSED_SUCCESS,
    );
  }
}
