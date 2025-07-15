// dto/get-vendor-order-report.dto.ts
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class GetVendorOrderReportDto {
  @IsNotEmpty()
  @IsString()
  restaurant_id: string;

  @IsIn(['all', 'day', 'week', 'year'])
  range: string;
}
