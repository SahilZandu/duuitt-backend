import { IsNotEmpty, IsEnum, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class GeoLocation {
  @IsNotEmpty()
  lat: string; // Change to `number` if needed

  @IsNotEmpty()
  lng: string; // Change to `number` if needed
}

enum PaymentMode {
  CASH = 'cash',
  ONLINE = 'online',
}

export class FindRiderDto {
  @IsObject()
  @ValidateNested()
  @Type(() => GeoLocation) // Converts plain object to GeoLocation instance
  geo_location: GeoLocation;

  @IsNotEmpty()
  @IsEnum(PaymentMode, { message: 'Payment mode must be either cash or online' })
  payment_mode: PaymentMode;

  @IsNotEmpty()
  total_amount: number;

  @IsNotEmpty()
  parcel_id: string;
}
