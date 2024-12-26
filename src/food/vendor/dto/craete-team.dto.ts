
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
    IsBoolean
  } from 'class-validator';
  import { Type } from 'class-transformer';
  class Permissions{
   
    @IsNumber()
    id:number

    @IsNotEmpty()
    name:string
     
    @IsNotEmpty()
    @IsBoolean()
    active:boolean

  //   @IsArray()
  //  // @ArrayNotEmpty()
  //   @IsIn(['menu_management', 'store_online_offline', 'manage_team_members', 
  //   'payments', 'orders_management', 'orders_management', 'order_history', 'offers', 
  //   'business_profile_update', 'settings', 'product_management'], { each: true, message: "Permission must be either 'menu_management', 'store_online_offline', 'manage_team_members', 'payments', 'orders_management', 'orders_management', 'order_history', 'offers', 'business_profile_update', 'settings', 'product_management'" })
  //   permission: string[];
  }
  class Roles{
    @IsNumber()
    id:number

    @IsNotEmpty()
    name:string
    
    @IsBoolean()
    active:boolean

  }
export class CreateTeamDto {

  @IsOptional()
   vendor_id:any

  @IsNotEmpty()
  restaurant_id:any
   
  @IsNotEmpty()
    first_name:string;

    @IsNotEmpty()
    last_name:string;

    @IsNumber()
    @IsNotEmpty()
    phone?: number;
   
    @IsNotEmpty()
    @IsEmail()
    email?: string;

    @IsObject()
    @ValidateNested()
    @Type(() => Roles)  
    roles:Roles

    @IsObject()
    @ValidateNested()   // Ensures nested validation of the Address object
    @Type(() => Permissions)  
    permissions:Permissions

  
  
}
