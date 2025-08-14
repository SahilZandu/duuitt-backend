import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import { OfferService } from './offer.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { _500_error } from 'src/common/utilities/500';
import { UpdateVendorOfferStatusDto } from './dto/update-vendor-offer-status.dto';

@Controller('offers')
export class OfferController {
  constructor(private readonly offerService: OfferService) {}

  @Post()
  async create(@Body() createOfferDto: CreateOfferDto) {
    try {
      console.log('[CREATE CONTROLLER] Payload received:', createOfferDto);
      const data = await this.offerService.create(createOfferDto);
      return {
        statusCode: 200,
        data,
        message: 'Offer created successfully',
        status: 'success',
      };
    } catch (error) {
      console.error('[CREATE CONTROLLER] Error:', error);
      return {
        statusCode: 500,
        message: 'Something went wrong.',
        data: null,
        status: 'failure',
      };
    }
  }

  @Post('/all')
  async findAll(@Body() body: any, @Req() req: any) {
    try {
      if (req.user.user_type !== 'admin' && !body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'error',
          data: null,
          message: 'Restaurant id is required for non-admin users',
        };
      }

      const data = await this.offerService.findAll(
        body.restaurant_id,
        req.user.user_type,
      );

      return {
        statusCode: 200,
        status: 'success',
        data,
        message: 'Offers retrieved successfully',
      };
    } catch (error) {
      console.error(error);
      return {
        statusCode: 500,
        status: 'error',
        data: null,
        message: 'Internal server error',
      };
    }
  }

  @Post('/recomended-offer')
  async recomendedOffer(@Body() body: any) {
    try {
      if (!body.restaurant_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Restaurant id is required',
        };
      }
      const data = await this.offerService.recomendedOffer(body.restaurant_id);
      return {
        statusCode: 200,
        data: data,
        message: 'Offers retrieved successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('/update')
  async update(@Body() updateOfferDto: UpdateOfferDto) {
    try {
      if (!updateOfferDto.offer_id) {
        return {
          statusCode: 400,
          status: 'success',
          data: null,
          message: 'Offer id is required',
        };
      }
      const data = await this.offerService.update(updateOfferDto);
      return {
        statusCode: 200,
        data: data,
        message: 'Offer updated successfully',
        status: 'success',
      };
    } catch (error) {
      _500_error.data = error;
      return _500_error;
    }
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    try {
      await this.offerService.delete(id);
      return {
        statusCode: 200,
        data: null,
        message: 'Offer deleted successfully',
        status: 'success',
      };
    } catch (error) {
      return _500_error;
    }
  }

  @Post('/search')
  async search(@Body() body: any) {
    try {
      let data = await this.offerService.search(body);
      return {
        statusCode: 200,
        status: 'success',
        data: data,
        message: 'Offers fetched successfully',
      };
    } catch (err) {
      return _500_error;
    }
  }
  // @Post('/vendor-offer-status')
  // async updateOfferAcceptanceStatus(
  //   @Body() body: { offer_id: string; is_vendor_accepted: boolean },
  // ) {
  //   try {
  //     const data = await this.offerService.updateVendorOfferStatus(body);
  //     return {
  //       statusCode: 200,
  //       status: 'success',
  //       data,
  //       message: `Offer has been ${body.is_vendor_accepted ? 'accepted' : 'rejected'} successfully.`,
  //     };
  //   } catch (err) {
  //     console.error('❌ Error updating offer status:', err);
  //     return {
  //       statusCode: 500,
  //       status: 'error',
  //       message: 'Failed to update offer status',
  //     };
  //   }
  // }

  @Post('/vendor-offer-status')
  async updateOfferAcceptanceStatus(
    @Body() body: { offer_id: string; is_vendor_accepted: boolean },
    @Req() req: any, // assuming you have user info in req.user
  ) {
    const vendorId = req.user?.sub; // Vendor ID from JWT from
    if (!vendorId || req.user.user_type !== 'vendor') {
      return {
        statusCode: 401,
        status: 'error',
        message: 'Unauthorized: Vendor authentication required',
      };
    }
    try {
      console.log('[UPDATE OFFER STATUS] Vendor ID:', vendorId);
      const data = await this.offerService.updateVendorOfferStatus({
        ...body,
        vendor_id: vendorId,
      });

      return {
        statusCode: 200,
        status: 'success',
        data,
        message: `Offer has been ${
          body.is_vendor_accepted ? 'accepted' : 'rejected'
        } successfully.`,
      };
    } catch (err) {
      console.error('❌ Error updating offer status:', err);
      return {
        statusCode: 500,
        status: 'error',
        message: 'Failed to update offer status',
      };
    }
  }

  // List vendor offers
  @Get('vendor/:offerId')
  async getVendorOffers(@Param('offerId') offerId: string) {
    const offers = await this.offerService.getVendorOffers(offerId);
    return { status: 'success', data: offers };
  }

  // Change offer status
  @Post(':offerId/vendor-status')
  async updateVendorStatus(
    @Param('offerId') offerId: string,
    @Body() dto: UpdateVendorOfferStatusDto,
  ) {
    const result = await this.offerService.updateVendorStatus(offerId, dto);
    return { status: 'success', data: result };
  }
}
