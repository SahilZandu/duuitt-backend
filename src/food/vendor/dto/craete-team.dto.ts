import {
  IsOptional,
  IsEmail,
  IsNumber,
  IsNotEmpty,
  IsArray,
  IsIn,
  IsObject,
  ArrayNotEmpty,
  ValidateNested,
  IsBoolean,
  Validate,
  IsString,
  Length,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { GlobalValidation } from 'src/common/validations/validations';
class Permissions {
  @IsNumber()
  id: number;

  @IsNotEmpty()
  @IsBoolean()
  @Transform(({ value }) => value === true)
  active: boolean;

  @IsNotEmpty()
  @IsIn(
    [
      'Menu Management',
      'Menu Item in-stock / out of stock',
      'Store Online / Offline',
      'Manage Team members',
      'Payments',
      'Orders Management (Accept / Decline)',
      'Orders Management (Status update once accepted)',
      'Order History',
      'Offers',
      'Business Profile update',
      'Settings (feedback, FSSAI document, bank details, time management etc.)',
      'Product Management',
    ],
    //   ['menu_management', 'store_online_offline', 'manage_team_members',
    // 'payments', 'orders_management', 'orders_management', 'order_history', 'offers',
    // 'business_profile_update', 'settings', 'product_management']
    { each: true, message: 'Please provide correct permission' },
  )
  name: string;
}
class Roles {
  @IsNumber()
  id: number;

  @IsNotEmpty()
  name: string;

  @IsBoolean()
  @Transform(({ value }) => value === true)
  active: boolean;
}
export class CreateTeamDto {
  @IsOptional()
  vendor_id: any;

  @IsNotEmpty()
  restaurant_id: any;

  @IsOptional()
  first_name: string;

  @IsOptional()
  last_name: string;

  @IsNumber()
  @IsNotEmpty()
  phone?: number;

  @IsNotEmpty()
  @Validate(GlobalValidation, ['IsEmail'], { message: 'Email format is wrong' })
  email?: string;

  @IsObject()
  @ValidateNested()
  @Type(() => Roles)
  roles: Roles;

  @IsArray()
  @ValidateNested() // Ensures nested validation of the Address object
  @Type(() => Permissions)
  permissions: Permissions;

  @IsNotEmpty()
  @IsBoolean()
  @Transform(({ value }) => value === true)
  is_active: boolean;

  @IsOptional()
  @IsNumber()
  otp?: number;

  @IsOptional()
  @IsString()
  token?: string;

  @IsOptional({ message: 'Password cannot be empty' })
  @IsString({ message: 'Password must be a string' })
  @Length(6, 50)
  password?: string;

  @IsOptional()
  role: string;

  @IsOptional()
  name: string;
}
