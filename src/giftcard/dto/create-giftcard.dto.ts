import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { GiftCardType } from '../schema/giftcard.schema';

export class CreateGiftCardDto {
  @IsEnum(GiftCardType)
  type: GiftCardType;

  @IsString()
  @IsNotEmpty()
  image: string;
}
