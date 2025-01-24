// dto/create-addon.dto.ts
import { IsOptional,IsBoolean, IsNotEmpty, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAddonDto {
  
  @IsOptional()
  restaurant_id:any;

  @IsOptional()
  food_item_id:any;


  @IsNotEmpty()
  group_name: string;

  @IsBoolean()
  is_price_related: boolean;

  @IsArray()
  @Type(() => Object)
  addon: { name: string, price: number, position: number }[];
}
