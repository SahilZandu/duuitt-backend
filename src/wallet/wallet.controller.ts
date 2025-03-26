import { Body, Controller, Get, Param, Patch, NotFoundException, BadRequestException, Query, Req } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { UpdateWalletDto } from './dto/wallet.dto';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  // Get Wallet Details (Creates if not exists)
  @Get(':rider_id')
  // async getWallet(
  //   @Req() req: any,
  //   @Param('rider_id') rider_id: string,
  //   @Query('transaction_history') transactionHistory?: string,
  //   @Query('page') page: string = '1',
  //   @Query('limit') limit: string = '10',
  //   @Query('range') range: 'day' | 'week' | 'month' | 'all' = 'all'
  // ) {
  //   const wallet = await this.walletService.getWallet(req.user, rider_id);
  
  //   if (transactionHistory === 'true') {
  //     const transactions = await this.walletService.getTransactionHistory(
  //       wallet,
  //       parseInt(page),
  //       parseInt(limit),
  //       range
  //     );
  
  //     return {
  //       statusCode: 200,
  //       data: transactions,
  //       status: 'success',
  //       message: `Transaction history retrieved successfully for ${range}`,
  //     };
  //   }
  
  //   return {
  //     statusCode: 200,
  //     data: wallet,
  //     status: 'success',
  //     message: wallet ? 'Wallet retrieved successfully' : 'Wallet created successfully',
  //   };
  // }

  async getWallet(
    @Req() req: any,
    @Param('rider_id') rider_id: string,
    @Query('transaction_history') transactionHistory?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('range') range: 'day' | 'week' | 'month' | 'all' = 'all',
    @Query('status') status?: 'deposits' | 'duuitt_credits' | 'all'
  ) {
    const wallet = await this.walletService.getWallet(req.user, rider_id);
  
    if (transactionHistory === 'true') {
      const transactions = await this.walletService.getTransactionHistory(
        req.user,
        wallet,
        parseInt(page),
        parseInt(limit),
        range,
        status,
      );
  
      return {
        statusCode: 200,
        data: transactions,
        status: 'success',
        message: `Transaction history retrieved successfully for ${range} and status: ${status}`,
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
  async updateBalance(@Body() dto: UpdateWalletDto, @Req() req:any) {
    const wallet = await this.walletService.updateBalance(dto,req.user);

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
  async canAcceptRide(@Param('rider_id') rider_id: string, @Req() req:any) {
    const canAccept = await this.walletService.canAcceptRide(rider_id, req.user);

    return {
      statusCode: canAccept ? 200 : 400,
      data: { canAccept },
      status: canAccept ? 'success' : 'error',
      message: canAccept ? 'Rider can accept ride' : 'Insufficient balance to accept ride',
    };
  }

  @Get('total-earnings/:rider_id')
  async getTotalEarnings(@Param('rider_id') rider_id: string, @Req() req:any) {
    const earnings = await this.walletService.getTotalEarnings(rider_id,req.user);

    return {
      statusCode: 200,
      data: earnings,
      status: 'success',
      message: 'Total earnings retrieved successfully',
    };
  }
}
