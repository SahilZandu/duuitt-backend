import { IsBoolean, IsNotEmpty } from 'class-validator';

export class ToggleWalletVisibilityDto {
  @IsNotEmpty()
  @IsBoolean()
  is_wallet_show: boolean;
}
