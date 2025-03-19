import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { UpdateWalletDto } from './dto/wallet.dto';

@Controller('wallet')
export class WalletController {
    constructor(private readonly walletService: WalletService) {}

    // Get Wallet Details
  @Get(':rider_id')
  async getWallet(@Param('rider_id') rider_id: string) {
    return this.walletService.getWallet(rider_id);
  }

  // Update Wallet Balance (Credit/Debit)
  @Patch('update-balance')
  async updateBalance(@Body() dto: UpdateWalletDto) {
    return this.walletService.updateBalance(dto);
  }

  // Check if Rider Can Accept Ride
  @Get('can-accept/:rider_id')
  async canAcceptRide(@Param('rider_id') rider_id: string) {
    return { canAccept: await this.walletService.canAcceptRide(rider_id) };
  }
}
