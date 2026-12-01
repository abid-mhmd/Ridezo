import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class BookingPassengerDetailDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;

  @IsIn(['male', 'female', 'other'])
  gender: 'male' | 'female' | 'other';

  @IsInt()
  @Min(1)
  @Max(120)
  age: number;
}

export class CreateBookingDto {
  @IsMongoId()
  rideId: string;

  @IsInt()
  @Min(1)
  seatsRequested: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BookingPassengerDetailDto)
  passengers: BookingPassengerDetailDto[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  message?: string;
}
