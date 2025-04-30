import { IsBoolean, IsNotEmpty, IsString } from 'class-validator';

export class CheckDeviceIdDto {
  @IsString({ message: 'device_id must be a string' })
  @IsNotEmpty({ message: 'device_id is required' })
  device_id: string;
}
