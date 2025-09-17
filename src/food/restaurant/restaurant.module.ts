import { Module } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { RestaurantController } from './restaurant.controller';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Restaurant,
  RestaurantSchema,
} from '../restaurant/entities/restaurant.entity';
import { Vendor, VendorSchema } from '../vendor/entities/vendor.schema';
import {
  CustomerLikeRestaurant,
  CustomerLikeRestaurantSchema,
} from '../restaurant/entities/curtomer-like-restaurant';
import {
  FoodItem,
  FoodItemSchema,
} from '../food-item/entities/food-item.entity';
import {
  DishItem,
  DishItemSchema,
} from '../dish-items/entities/dish-item.entity';
import {
  DishCategory,
  DishCategorySchema,
} from '../dish-category/entities/dish-category.entity';
import {
  MenuGroup,
  MenuGroupSchema,
} from '../menu-group/entities/menu-group.entity';
import {
  MenuFoodItem,
  MenuFoodItemSchema,
} from '../menu-food-item/entities/menu-food-item.entity';
import {
  FoodOrder,
  FoodOrderSchema,
} from '../food-order/entities/food-order.entity';
import { Team, TeamSchema } from '../vendor/entities/team.schema';
import { Banner, BannerSchema } from 'src/food/vendor/entities/banner.schema'; // ✅ use 'Banner' not 'BannerModel'
import {
  VendorRequest,
  VendorRequestSchema,
} from '../vendor-requests/entities/vendorrequest.entity';
import { AwsS3Module } from 'src/aws-s3/aws-s3.module';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Vendor.name, schema: VendorSchema },
      { name: Team.name, schema: TeamSchema },
      {
        name: CustomerLikeRestaurant.name,
        schema: CustomerLikeRestaurantSchema,
      },
      { name: FoodItem.name, schema: FoodItemSchema },
      { name: DishItem.name, schema: DishItemSchema },
      { name: DishCategory.name, schema: DishCategorySchema },
      { name: MenuGroup.name, schema: MenuGroupSchema },
      { name: MenuFoodItem.name, schema: MenuFoodItemSchema },
      { name: FoodOrder.name, schema: FoodOrderSchema },
      { name: Banner.name, schema: BannerSchema },
      { name: VendorRequest.name, schema: VendorRequestSchema },
    ]),
    AwsS3Module,
  ],
  controllers: [RestaurantController],
  providers: [RestaurantService],
})
export class RestaurantModule {}
