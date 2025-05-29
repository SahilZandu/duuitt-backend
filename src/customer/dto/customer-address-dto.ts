import {
  IsLatLong,
  IsNotEmpty,
  IsOptional,
  Validate,
  IsEnum,
  IsObject,
  ValidateNested,
  IsNotEmptyObject,
  ValidateIf,
} from 'class-validator';
import { GlobalValidation } from 'src/common/validations/validations';
import { Type } from 'class-transformer';
class GeoLocation {
  @IsNotEmpty()
  lat: string;

  @IsNotEmpty()
  lng: string;
}
export class CustomerAddressDto {
  @ValidateIf((o) => o.type === 'update') // ✅ Only validate _id when type is 'update'
  @IsNotEmpty({ message: 'Address _id must be provided when updating address' })
  _id?: string; // Optional normally, but required if type = 'update'

  @IsNotEmpty()
  title: string;

  // @IsNotEmpty()
  @IsOptional()
  name: string;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsNumber'], {
    message: 'Phone number should be number',
  })
  phone: number;

  @IsNotEmpty()
  address: string;

  @IsOptional()
  landmark?: string;

  @IsNotEmpty()
  @IsEnum(['add', 'update', 'delete'], {
    message: 'type can be add,edit,delete',
  })
  type: string;

  @IsNotEmpty()
  address_detail: string;

  @IsObject({ message: 'Location must be an object' })
  @ValidateNested({ each: true })
  @Type(() => GeoLocation)
  geo_location: GeoLocation;

  @IsNotEmpty()
  location_id: string;
}
