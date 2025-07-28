// GetOrderHistoryDto.ts
import {
  IsNotEmpty,
  IsMongoId,
  IsIn,
  IsOptional,
  IsString,
  IsNumber,
} from 'class-validator';

export class GetOrderHistoryDto {
  @IsNotEmpty({ message: 'restaurant_id is required' })
  @IsMongoId({ message: 'restaurant_id must be a valid Mongo ID' })
  restaurant_id: string;

  @IsNotEmpty({ message: 'status is required' })
  @IsIn(['all', 'completed', 'declined', 'cancelled'], {
    message: 'status must be one of: all, completed, declined,cancelled',
  })
  status: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsNumber()
  limit?: number;
}
