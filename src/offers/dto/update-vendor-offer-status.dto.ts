// offers/dto/update-vendor-offer-status.dto.ts
import { IsBoolean, IsEnum, IsString } from 'class-validator';

export class UpdateVendorOfferStatusDto {
  @IsString()
  vendor_id: string;

  @IsEnum(['pending', 'active', 'deactivate'])
  status: 'pending' | 'active' | 'deactivate';
}
