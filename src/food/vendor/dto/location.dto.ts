import { IsIn, IsArray, IsNumber } from 'class-validator';

export class LocationDto {
  @IsIn(['Point'], { message: 'Type must be Point' })
  type: 'Point';

  @IsArray()
  @IsNumber({}, { each: true })
  coordinates: [number, number]; // [longitude, latitude]
}
