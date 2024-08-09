import { IsString, IsNotEmpty, IsNumber ,IsDateString } from "class-validator";
export class CreateParcelOrderDto {

  @IsNotEmpty()
  @IsNumber()
  rider_id:number

  @IsNotEmpty()
  @IsNumber()
  parcel_id:number;

  @IsNotEmpty()
  @IsNumber()
  customer_id:number;

  @IsNotEmpty()
  @IsString()
  sender_primary_adress:string;
  
  @IsNotEmpty()
  @IsString()
  sendor_secondary_address:string;

  @IsNotEmpty()
  @IsString()
  receiver_primary_address:string;

  @IsNotEmpty()
  @IsString()
  receiver_secondary_address:string;
  @IsNotEmpty()
  @IsDateString()
  created_at:Date;

 
}
