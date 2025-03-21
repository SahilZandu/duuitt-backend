import { IsMongoId } from 'class-validator';

export class CheckRideDto {
  @IsMongoId()
  riderId: string;
}
