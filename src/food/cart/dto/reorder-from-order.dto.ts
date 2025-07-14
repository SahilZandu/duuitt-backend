// src/cart/dto/reorder-from-order.dto.ts

import { IsMongoId } from 'class-validator';

export class ReorderFromOrderDto {
  @IsMongoId({ message: 'Invalid order_id' })
  order_id: string;
}
