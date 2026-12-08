import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { SafetyIncidentEntity } from '../../../domain/entities/safety-incident.entity';
import {
  SafetyIncidentSeverity,
  SafetyIncidentStatus,
  SafetyIncidentType,
} from '../../../domain/enums/safety.enums';
import type {
  CreateSafetyIncidentData,
  FindSafetyIncidentsParams,
  ISafetyIncidentRepository,
  PaginatedSafetyIncidentsResult,
  UpdateSafetyIncidentResolutionData,
} from '../../../domain/repositories/safety-incident.repository';
import {
  SafetyIncident,
  type SafetyIncidentDocument,
} from './safty-incident.shema';

@Injectable()
export class MongooseSafetyIncidentRepository implements ISafetyIncidentRepository {
  constructor(
    @InjectModel(SafetyIncident.name)
    private readonly _model: Model<SafetyIncidentDocument>,
  ) {}

  async create(data: CreateSafetyIncidentData): Promise<SafetyIncidentEntity> {
    const created = await this._model.create({
      rideId: data.rideId ? new Types.ObjectId(data.rideId) : null,
      reporterId: new Types.ObjectId(data.reporterId),
      reportedUserId: data.reportedUserId
        ? new Types.ObjectId(data.reportedUserId)
        : null,
      type: data.type,
      category: data.category,
      severity: data.severity,
      status: data.status ?? SafetyIncidentStatus.OPEN,
      description: data.description,
      location: data.location ?? null,
      safetyConfirmedAt: data.safetyConfirmedAt ?? null,
      safetyConfirmationNote: data.safetyConfirmationNote ?? null,
    });

    return this._toEntity(created);
  }

  async findById(id: string): Promise<SafetyIncidentEntity | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await this._model.findById(id).exec();
    return doc ? this._toEntity(doc) : null;
  }

  async findLatestOpenSosByReporter(
    reporterId: string,
    rideId?: string,
  ): Promise<SafetyIncidentEntity | null> {
    if (!Types.ObjectId.isValid(reporterId)) return null;

    const filter: Record<string, unknown> = {
      reporterId: new Types.ObjectId(reporterId),
      type: SafetyIncidentType.SOS,
      status: {
        $in: [SafetyIncidentStatus.OPEN, SafetyIncidentStatus.INVESTIGATING],
      },
    };

    if (rideId && Types.ObjectId.isValid(rideId)) {
      filter.rideId = new Types.ObjectId(rideId);
    }

    const doc = await this._model
      .findOne(filter)
      .sort({ createdAt: -1 })
      .exec();

    return doc ? this._toEntity(doc) : null;
  }

  async markSafetyConfirmed(
    id: string,
    confirmedAt: Date,
    note?: string | null,
  ): Promise<SafetyIncidentEntity | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const updated = await this._model
      .findByIdAndUpdate(
        id,
        {
          $set: {
            safetyConfirmedAt: confirmedAt,
            safetyConfirmationNote: note ?? null,
          },
        },
        { new: true },
      )
      .exec();

    return updated ? this._toEntity(updated) : null;
  }

  async findMany(
    params: FindSafetyIncidentsParams,
  ): Promise<PaginatedSafetyIncidentsResult> {
    const filter: Record<string, unknown> = {};

    if (params.reporterId && Types.ObjectId.isValid(params.reporterId)) {
      filter.reporterId = new Types.ObjectId(params.reporterId);
    }
    if (params.rideId && Types.ObjectId.isValid(params.rideId)) {
      filter.rideId = new Types.ObjectId(params.rideId);
    }
    if (params.type) {
      filter.type = params.type;
    }
    if (params.status) {
      filter.status = params.status;
    }
    if (params.severity) {
      filter.severity = params.severity;
    }
    if (params.search?.trim()) {
      const term = params.search.trim();
      const orClauses: Record<string, unknown>[] = [
        { description: { $regex: term, $options: 'i' } },
        { resolutionNote: { $regex: term, $options: 'i' } },
      ];
      if (Types.ObjectId.isValid(term)) {
        const oid = new Types.ObjectId(term);
        orClauses.push({ _id: oid }, { rideId: oid }, { reporterId: oid });
      }
      filter.$or = orClauses;
    }

    const skip = (params.page - 1) * params.limit;
    const baseScope: Record<string, unknown> = params.reporterId
      ? { reporterId: new Types.ObjectId(params.reporterId) }
      : {};

    const [
      docs,
      total,
      totalAll,
      open,
      investigating,
      resolved,
      dismissed,
      criticalSos,
    ] = await Promise.all([
      this._model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .exec(),
      this._model.countDocuments(filter).exec(),
      this._model.countDocuments(baseScope).exec(),
      this._model
        .countDocuments({ ...baseScope, status: SafetyIncidentStatus.OPEN })
        .exec(),
      this._model
        .countDocuments({
          ...baseScope,
          status: SafetyIncidentStatus.INVESTIGATING,
        })
        .exec(),
      this._model
        .countDocuments({
          ...baseScope,
          status: SafetyIncidentStatus.RESOLVED,
        })
        .exec(),
      this._model
        .countDocuments({
          ...baseScope,
          status: SafetyIncidentStatus.DISMISSED,
        })
        .exec(),
      this._model
        .countDocuments({
          ...baseScope,
          type: SafetyIncidentType.SOS,
          severity: SafetyIncidentSeverity.CRITICAL,
          status: {
            $in: [
              SafetyIncidentStatus.OPEN,
              SafetyIncidentStatus.INVESTIGATING,
            ],
          },
        })
        .exec(),
    ]);

    return {
      items: docs.map((d) => this._toEntity(d)),
      total,
      counts: {
        total: totalAll,
        open,
        investigating,
        resolved,
        dismissed,
        criticalSos,
      },
    };
  }

  async updateStatusAndResolution(
    id: string,
    data: UpdateSafetyIncidentResolutionData,
  ): Promise<SafetyIncidentEntity | null> {
    if (!Types.ObjectId.isValid(id)) return null;

    const updated = await this._model
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: data.status,
            resolutionNote: data.resolutionNote ?? null,
            resolvedBy: data.resolvedBy
              ? new Types.ObjectId(data.resolvedBy)
              : null,
            resolvedAt: data.resolvedAt ?? null,
          },
        },
        { new: true },
      )
      .exec();

    return updated ? this._toEntity(updated) : null;
  }

  private _toEntity(doc: SafetyIncidentDocument): SafetyIncidentEntity {
    return new SafetyIncidentEntity({
      id: doc._id.toString(),
      rideId: doc.rideId ? doc.rideId.toString() : null,
      reporterId: doc.reporterId.toString(),
      reportedUserId: doc.reportedUserId ? doc.reportedUserId.toString() : null,
      type: doc.type,
      category: doc.category,
      severity: doc.severity,
      status: doc.status,
      description: doc.description,
      location: doc.location
        ? {
            lat: doc.location.lat,
            lng: doc.location.lng,
            address: doc.location.address ?? null,
          }
        : null,
      safetyConfirmedAt: doc.safetyConfirmedAt ?? null,
      safetyConfirmationNote: doc.safetyConfirmationNote ?? null,
      resolutionNote: doc.resolutionNote ?? null,
      resolvedBy: doc.resolvedBy ? doc.resolvedBy.toString() : null,
      resolvedAt: doc.resolvedAt ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }
}
