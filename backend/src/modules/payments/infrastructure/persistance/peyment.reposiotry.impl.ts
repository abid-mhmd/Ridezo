import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { BaseMongooseRepository } from '../../../../infrastructure/persistence/mongoose/base-mongoose.repository';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import { PaymentStatus, RefundStatus } from '../../domain/enums/peymens.enums';
import type {
  AdminPaymentSummary,
  CreatePaymentData,
  IPaymentRepository,
  ListAdminPaymentsQuery,
  ListUserPaymentsQuery,
} from '../../domain/repositories/payment.repository';
import { Payment, type PaymentDocument } from './payment.shema';

@Injectable()
export class PaymentRepositoryImpl
  extends BaseMongooseRepository<Payment>
  implements IPaymentRepository
{
  constructor(
    @InjectModel(Payment.name)
    model: Model<Payment>,
  ) {
    super(model);
  }
  async create(data: CreatePaymentData): Promise<PaymentEntity> {
    const doc = await this.createDocument({
      bookingId: new Types.ObjectId(data.bookingId),
      rideId: new Types.ObjectId(data.rideId),
      passengerId: new Types.ObjectId(data.passengerId),
      driverId: new Types.ObjectId(data.driverId),
      amount: data.amount,
      currency: data.currency,
      provider: data.provider,
      gatewayOrderId: data.gatewayOrderId,
      receipt: data.receipt,
      status: PaymentStatus.PENDING,
      routeSnapshot: data.routeSnapshot,
    });

    return this._toEntity(doc);
  }

  async findById(paymentId: string): Promise<PaymentEntity | null> {
    const doc = await this.findDocumentById(paymentId);
    return doc ? this._toEntity(doc) : null;
  }

  async findByOrderId(gatewayOrderId: string): Promise<PaymentEntity | null> {
    const doc = await this.model.findOne({ gatewayOrderId }).exec();
    return doc ? this._toEntity(doc) : null;
  }

  async findLatestByBookingId(
    bookingId: string,
  ): Promise<PaymentEntity | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }
    const doc = await this.model
      .findOne({ bookingId: new Types.ObjectId(bookingId) })
      .sort({ createdAt: -1, _id: -1 })
      .exec();

    return doc ? this._toEntity(doc) : null;
  }

  async findPaidByBookingId(bookingId: string): Promise<PaymentEntity | null> {
    if (!Types.ObjectId.isValid(bookingId)) {
      return null;
    }
    const doc = await this.model
      .findOne({
        bookingId: new Types.ObjectId(bookingId),
        status: { $in: [PaymentStatus.PAID, PaymentStatus.REFUNDED] },
      })
      .sort({ createdAt: -1 })
      .exec();
    return doc ? this._toEntity(doc) : null;
  }

  async markAsPaid(
    paymentId: string,
    gatewayPaymentId: string,
    paidAt: Date,
  ): Promise<PaymentEntity | null> {
    if (!Types.ObjectId.isValid(paymentId)) {
      return null;
    }
    const doc = await this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(paymentId),
          status: PaymentStatus.PENDING,
        },
        {
          $set: {
            status: PaymentStatus.PAID,
            gatewayPaymentId,
            paidAt,
            failureReason: null,
          },
        },
        { new: true, runValidators: true },
      )
      .exec();
    return doc ? this._toEntity(doc) : null;
  }

  async markAsFailed(
    paymentId: string,
    reason: string,
  ): Promise<PaymentEntity | null> {
    if (!Types.ObjectId.isValid(paymentId)) {
      return null;
    }
    const doc = await this.model.findOneAndUpdate(
      {
        _id: new Types.ObjectId(paymentId),
        status: PaymentStatus.PENDING,
      },
      {
        $set: {
          status: PaymentStatus.FAILED,
          failureReason: reason,
        },
      },
      { new: true, runValidators: true },
    );
    return doc ? this._toEntity(doc) : null;
  }

  async requestRefund(
    paymentId: string,
    data: {
      amount: number;
      reason: string;
      requestedBy: string;
      requestedAt: Date;
    },
  ): Promise<PaymentEntity | null> {
    if (
      !Types.ObjectId.isValid(paymentId) ||
      !Types.ObjectId.isValid(data.requestedBy)
    ) {
      return null;
    }

    const doc = await this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(paymentId),
          status: PaymentStatus.PAID,
          'refund.status': RefundStatus.NONE,
        },
        {
          $set: {
            'refund.status': RefundStatus.REQUESTED,
            'refund.amount': data.amount,
            'refund.reason': data.reason,
            'refund.requestedBy': new Types.ObjectId(data.requestedBy),
            'refund.requestedAt': data.requestedAt,
          },
        },
        { new: true, runValidators: true },
      )
      .exec();

    return doc ? this._toEntity(doc) : null;
  }

  async updateRefundResult(
    paymentId: string,
    data: {
      refundStatus: RefundStatus;
      amount?: number;
      gatewayRefundId?: string | null;
      processedBy: string;
      processedAt: Date;
      adminNote: string | null;
      markPaymentRefunded?: boolean;
    },
  ): Promise<PaymentEntity | null> {
    if (
      !Types.ObjectId.isValid(paymentId) ||
      !Types.ObjectId.isValid(data.processedBy)
    ) {
      return null;
    }

    const updateSet: Record<string, unknown> = {
      'refund.status': data.refundStatus,
      'refund.processedBy': new Types.ObjectId(data.processedBy),
      'refund.processedAt': data.processedAt,
      'refund.adminNote': data.adminNote,
    };

    if (data.amount !== undefined) {
      updateSet['refund.amount'] = data.amount;
    }
    if (data.gatewayRefundId !== undefined) {
      updateSet['refund.gatewayRefundId'] = data.gatewayRefundId;
    }
    if (data.markPaymentRefunded) {
      updateSet.status = PaymentStatus.REFUNDED;
    }

    const doc = await this.model
      .findOneAndUpdate(
        {
          _id: new Types.ObjectId(paymentId),
          status: PaymentStatus.PAID,
        },
        { $set: updateSet },
        { new: true, runValidators: true },
      )
      .exec();

    return doc ? this._toEntity(doc) : null;
  }
  async findByUserId(
    userId: string,
    query: ListUserPaymentsQuery,
  ): Promise<{ payments: PaymentEntity[]; total: number }> {
    if (!Types.ObjectId.isValid(userId)) {
      return { payments: [], total: 0 };
    }

    const userObjectId = new Types.ObjectId(userId);
    const filter: Record<string, unknown> = {};

    if (query.role === 'passenger') {
      filter.passengerId = userObjectId;
    } else if (query.role === 'driver') {
      filter.driverId = userObjectId;
    } else {
      filter.$or = [{ passengerId: userObjectId }, { driverId: userObjectId }];
    }

    if (query.status) {
      filter.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      payments: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async findAll(
    query: ListAdminPaymentsQuery,
  ): Promise<{ payments: PaymentEntity[]; total: number }> {
    const filter: Record<string, unknown> = {};

    if (query.status) {
      filter.status = query.status;
    }

    if (query.refundStatus) {
      filter['refund.status'] = query.refundStatus;
    }

    if (query.search?.trim()) {
      const escaped = query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      filter.$or = [
        { gatewayOrderId: regex },
        { gatewayPaymentId: regex },
        { receipt: regex },
        { 'routeSnapshot.originName': regex },
        { 'routeSnapshot.destinationName': regex },
        { 'refund.gatewayRefundId': regex },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [docs, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(query.limit)
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    return {
      payments: docs.map((doc) => this._toEntity(doc)),
      total,
    };
  }

  async getAdminSummary(): Promise<AdminPaymentSummary> {
    const [result] = await this.model
      .aggregate<{
        totalTransactions: number;
        paidCount: number;
        pendingCount: number;
        failedCount: number;
        refundedCount: number;
        pendingRefundRequests: number;
        grossRevenue: number;
        totalRefundedAmount: number;
      }>([
        {
          $group: {
            _id: null,
            totalTransactions: { $sum: 1 },
            paidCount: {
              $sum: {
                $cond: [{ $eq: ['$status', PaymentStatus.PAID] }, 1, 0],
              },
            },
            pendingCount: {
              $sum: {
                $cond: [{ $eq: ['$status', PaymentStatus.PENDING] }, 1, 0],
              },
            },
            failedCount: {
              $sum: {
                $cond: [{ $eq: ['$status', PaymentStatus.FAILED] }, 1, 0],
              },
            },
            refundedCount: {
              $sum: {
                $cond: [{ $eq: ['$status', PaymentStatus.REFUNDED] }, 1, 0],
              },
            },
            pendingRefundRequests: {
              $sum: {
                $cond: [
                  { $eq: ['$refund.status', RefundStatus.REQUESTED] },
                  1,
                  0,
                ],
              },
            },
            grossRevenue: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$status',
                      [PaymentStatus.PAID, PaymentStatus.REFUNDED],
                    ],
                  },
                  '$amount',
                  0,
                ],
              },
            },
            totalRefundedAmount: {
              $sum: {
                $cond: [
                  { $eq: ['$refund.status', RefundStatus.PROCESSED] },
                  '$refund.amount',
                  0,
                ],
              },
            },
          },
        },
      ])
      .exec();

    if (!result) {
      return {
        totalTransactions: 0,
        paidCount: 0,
        pendingCount: 0,
        failedCount: 0,
        refundedCount: 0,
        pendingRefundRequests: 0,
        grossRevenue: 0,
        totalRefundedAmount: 0,
        netRevenue: 0,
      };
    }

    return {
      totalTransactions: result.totalTransactions,
      paidCount: result.paidCount,
      pendingCount: result.pendingCount,
      failedCount: result.failedCount,
      refundedCount: result.refundedCount,
      pendingRefundRequests: result.pendingRefundRequests,
      grossRevenue: Math.round(result.grossRevenue * 100) / 100,
      totalRefundedAmount: Math.round(result.totalRefundedAmount * 100) / 100,
      netRevenue:
        Math.round((result.grossRevenue - result.totalRefundedAmount) * 100) /
        100,
    };
  }

  private _toEntity(doc: PaymentDocument): PaymentEntity {
    const plain = doc.toObject();
    const refund = plain.refund;

    return {
      id: doc._id.toString(),
      bookingId: doc.bookingId.toString(),
      rideId: doc.rideId.toString(),
      passengerId: doc.passengerId.toString(),
      driverId: doc.driverId.toString(),
      amount: plain.amount,
      currency: plain.currency,
      provider: plain.provider,
      gatewayOrderId: plain.gatewayOrderId,
      gatewayPaymentId: plain.gatewayPaymentId ?? null,
      receipt: plain.receipt,
      status: plain.status,
      failureReason: plain.failureReason ?? null,
      paidAt: plain.paidAt ?? null,
      routeSnapshot: {
        originName: plain.routeSnapshot.originName,
        destinationName: plain.routeSnapshot.destinationName,
        departureTime: plain.routeSnapshot.departureTime,
        seatsBooked: plain.routeSnapshot.seatsBooked,
      },
      refund: {
        status: refund?.status ?? RefundStatus.NONE,
        amount: refund?.amount ?? 0,
        reason: refund?.reason ?? null,
        gatewayRefundId: refund?.gatewayRefundId ?? null,
        requestedBy: refund?.requestedBy ? String(refund.requestedBy) : null,
        requestedAt: refund?.requestedAt ?? null,
        processedBy: refund?.processedBy ? String(refund.processedBy) : null,
        processedAt: refund?.processedAt ?? null,
        adminNote: refund?.adminNote ?? null,
      },
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
    };
  }
}
