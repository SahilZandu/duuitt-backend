import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { TopupService } from './topup.service';
import { PurchaseTopUpDto } from './dto/purchase-topup.dto';
import { CreateTopUpDto, TopUpType } from './dto/create-topup.dto';

@Controller('topup')
export class TopupController {
    constructor(private readonly topupService: TopupService) {}

    @Post('create')
    async create(@Body() dto: CreateTopUpDto) {
      return {
        statusCode: 200,
        data: await this.topupService.createTopUp(dto),
        status: 'success',
        message: 'Top-up created successfully',
      };
    }

    //logic to accepting ride or not
    @Get('can-accept-ride')
    async canAcceptRide(@Query('riderId') riderId: string) {
        if (!riderId) {
        return {
            statusCode: 400,
            status: 'error',
            message: 'Rider ID is required',
        };
        }

        const canAccept = await this.topupService.canAcceptRide(riderId);
        
        return {
        statusCode: 200,
        data: { canAccept },
        status: 'success',
        message: canAccept ? 'Rider can accept ride' : 'Rider cannot accept ride',
        };
    }
  
    @Get(':type')
    async getTopUps(@Param('type') type: string,@Req() req: any) {
      console.log(type);
        const validTypes = ['day', 'week', 'month', 'all'];
        if (!validTypes.includes(type)) {
            return { statusCode: 400, message: 'Invalid type. Use day, week, month, or all.' };
        }

        const topUps = await this.topupService.getTopUpsForRider(req.user.id, type === 'all' ? undefined : (type as TopUpType));
        return {
            statusCode: 200,
            data: topUps,
            status: 'success',
            message: 'Top-ups retrieved successfully',
        };
    }
  
    @Post('purchase')
    async purchase(@Body() dto: PurchaseTopUpDto) {
      return {
        statusCode: 200,
        data: await this.topupService.purchaseTopUp(dto),
        status: 'success',
        message: 'Top-up purchased successfully',
      };
    }

    //to get rider history

    @Get('history/:riderId')
    async history(@Param('riderId') riderId: string) {
      return {
        statusCode: 200,
        data: await this.topupService.getPurchaseHistory(riderId),
        status: 'success',
        message: 'Transaction history retrieved successfully',
      };
    }
}
