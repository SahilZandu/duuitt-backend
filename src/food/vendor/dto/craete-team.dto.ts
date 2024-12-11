
import {

    IsOptional,
    IsEmail,
    IsNumber,
    IsNotEmpty,
    IsArray,
    IsIn
  } from 'class-validator';
  
export class CreateTeamDto {

  @IsNotEmpty()
   vendor_id:any
  @IsNotEmpty()
  restaurant_id:any
   
  @IsNotEmpty()
    first_name:string;

    @IsNotEmpty()
    last_name:string;

    @IsNumber()
    @IsOptional()
    phone?: number;
   
    @IsOptional()
    @IsEmail()
    email?: string;

    @IsArray()
    @IsIn(['full_access','member'], { each: true })
    roles:string[]

    @IsArray()
    @IsIn(['all','menu_management', 'store_online_offline', 'manage_team_members', 
    'payments', 'orders_management', 'orders_management', 'order_history', 'offers', 
    'business_profile_update', 'settings', 'product_management'], { each: true })
    permissions:string[]

  
  
}
