import { Body, Controller, Get, Param, Patch, NotFoundException, BadRequestException, Query } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { UpdateWalletDto } from './dto/wallet.dto';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  // Get Wallet Details (Creates if not exists)
  @Get(':rider_id')
  async getWallet(
    @Param('rider_id') rider_id: string,
    @Query('transaction_history') transactionHistory?: string
  ) {
    const wallet = await this.walletService.getWallet(rider_id);
  
    if (transactionHistory === 'true') {
      return {
        statusCode: 200,
        data: wallet.transaction_history,
        status: 'success',
        message: 'Transaction history retrieved successfully',
      };
    }
  
    return {
      statusCode: 200,
      data: wallet,
      status: 'success',
      message: wallet ? 'Wallet retrieved successfully' : 'Wallet created successfully',
    };
  }
  

  // Update Wallet Balance (Credit/Debit)
  @Patch('update-balance')
  async updateBalance(@Body() dto: UpdateWalletDto) {
    const wallet = await this.walletService.updateBalance(dto);

    if (!wallet) {
      throw new NotFoundException({
        statusCode: 404,
        status: 'error',
        message: 'Wallet not found',
      });
    }

    return {
      statusCode: 200,
      data: wallet,
      status: 'success',
      message: 'Wallet balance updated successfully',
    };
  }

  // Check if Rider Can Accept Ride
  @Get('can-accept/:rider_id')
  async canAcceptRide(@Param('rider_id') rider_id: string) {
    const canAccept = await this.walletService.canAcceptRide(rider_id);

    return {
      statusCode: canAccept ? 200 : 400,
      data: { canAccept },
      status: canAccept ? 'success' : 'error',
      message: canAccept ? 'Rider can accept ride' : 'Insufficient balance to accept ride',
    };
  }

  @Get('total-earnings/:rider_id')
  async getTotalEarnings(@Param('rider_id') rider_id: string) {
    const earnings = await this.walletService.getTotalEarnings(rider_id);

    return {
      statusCode: 200,
      data: { totalEarnings: earnings },
      status: 'success',
      message: 'Total earnings retrieved successfully',
    };
  }
}
