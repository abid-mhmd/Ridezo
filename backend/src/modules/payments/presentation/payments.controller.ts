import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiResponseHelper } from '../../../common/helpers/api-response.helper';
import type { ApiResponse } from '../../../common/interfaces/api-responce.interface';
import {
  JwtAuthGuard,
  type AccessTokenPayload,
} from '../../auth/presentation/guards/jwt-auth.guard';
import { CreatePaymentOrderDto } from '../application/dto/create-payment-order.dto';
import { ListMyPaymentsQueryDto } from '../application/dto/list-my-payments-query.dto';
import { RequestRefundDto } from '../application/dto/request-refund.dto';
import { VerifyPaymentDto } from '../application/dto/verify-payment.dto';
import {
  CREATE_PAYMENT_ORDER_USE_CASE,
  type ICreatePaymentOrderUseCase,
} from '../application/interfaces/create-payment-order.use-case.interface';
import {
  GET_BOOKING_PAYMENT_USE_CASE,
  type IGetBookingPaymentUseCase,
} from '../application/interfaces/get-booking-payment.use-case.interface';
import {
  LIST_MY_PAYMENTS_USE_CASE,
  type IListMyPaymentsUseCase,
} from '../application/interfaces/list-my-payments.use-case.interface';
import {
  REQUEST_REFUND_USE_CASE,
  type IRequestRefundUseCase,
} from '../application/interfaces/request-refund.use-case.interface';
import {
  VERIFY_PAYMENT_USE_CASE,
  type IVerifyPaymentUseCase,
} from '../application/interfaces/verify-payment.use-case.interface';
import { PAYMENT_ENDPOINTS } from './constants/payment-endpoints.constants';
import { PAYMENT_MESSAGES } from './constants/payment-messages.constants';
import type {
  CreatePaymentOrderResponseDto,
  PaymentResponseDto,
} from './dto/payment-response.dto';
import { PaymentMapper } from './mappers/payment.mapper';

type AuthenticatedRequest = Request & { user: AccessTokenPayload };

@Controller(PAYMENT_ENDPOINTS.BASE)
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(
    @Inject(CREATE_PAYMENT_ORDER_USE_CASE)
    private readonly _createPaymentOrderUseCase: ICreatePaymentOrderUseCase,
    @Inject(VERIFY_PAYMENT_USE_CASE)
    private readonly _verifyPaymentUseCase: IVerifyPaymentUseCase,
    @Inject(LIST_MY_PAYMENTS_USE_CASE)
    private readonly _listMyPaymentsUseCase: IListMyPaymentsUseCase,
    @Inject(GET_BOOKING_PAYMENT_USE_CASE)
    private readonly _getBookingPaymentUseCase: IGetBookingPaymentUseCase,
    @Inject(REQUEST_REFUND_USE_CASE)
    private readonly _requestRefundUseCase: IRequestRefundUseCase,
  ) {}

  @Post(PAYMENT_ENDPOINTS.CREATE_ORDER)
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreatePaymentOrderDto,
  ): Promise<ApiResponse<CreatePaymentOrderResponseDto>> {
    const result = await this._createPaymentOrderUseCase.execute(
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      PaymentMapper.toOrderResponse(result),
      PAYMENT_MESSAGES.ORDER_CREATED,
    );
  }

  @Post(PAYMENT_ENDPOINTS.VERIFY)
  @HttpCode(HttpStatus.OK)
  async verifyPayment(
    @Req() req: AuthenticatedRequest,
    @Body() dto: VerifyPaymentDto,
  ): Promise<ApiResponse<PaymentResponseDto>> {
    const payment = await this._verifyPaymentUseCase.execute(req.user.sub, dto);

    return ApiResponseHelper.success(
      PaymentMapper.toResponse(payment),
      PAYMENT_MESSAGES.PAYMENT_VERIFIED,
    );
  }

  @Get(PAYMENT_ENDPOINTS.MY_PAYMENTS)
  async listMyPayments(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListMyPaymentsQueryDto,
  ): Promise<ApiResponse<PaymentResponseDto[]>> {
    const result = await this._listMyPaymentsUseCase.execute(
      req.user.sub,
      query,
    );

    return ApiResponseHelper.paginated(
      PaymentMapper.toResponseList(result.payments),
      result.pagination,
      PAYMENT_MESSAGES.PAYMENTS_RETRIEVED,
    );
  }

  @Get(PAYMENT_ENDPOINTS.BY_BOOKING)
  async getBookingPayment(
    @Req() req: AuthenticatedRequest,
    @Param('bookingId') bookingId: string,
  ): Promise<ApiResponse<PaymentResponseDto | null>> {
    const payment = await this._getBookingPaymentUseCase.execute(
      bookingId,
      req.user.sub,
    );

    return ApiResponseHelper.success(
      payment ? PaymentMapper.toResponse(payment) : null,
      PAYMENT_MESSAGES.BOOKING_PAYMENT_RETRIEVED,
    );
  }
  
  @Post(PAYMENT_ENDPOINTS.REQUEST_REFUND)
  @HttpCode(HttpStatus.OK)
  async requestRefund(
    @Req() req: AuthenticatedRequest,
    @Param('paymentId') paymentId: string,
    @Body() dto: RequestRefundDto,
  ): Promise<ApiResponse<PaymentResponseDto>> {
    const payment = await this._requestRefundUseCase.execute(
      paymentId,
      req.user.sub,
      dto,
    );

    return ApiResponseHelper.success(
      PaymentMapper.toResponse(payment),
      PAYMENT_MESSAGES.REFUND_REQUESTED,
    );
  }
}
