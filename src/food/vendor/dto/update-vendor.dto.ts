import { PartialType } from '@nestjs/mapped-types';
import { CreateVendorDto } from './create-vendor.dto';
import {IsNotEmpty,} from 'class-validator';
export class UpdateVendorDto extends PartialType(CreateVendorDto) {

  
@IsNotEmpty()
bank_detail:{
    bank_name:string,
    account_number:string,
    ifsc_code:string
}

@IsNotEmpty()
fssai_detail:{
    account_number:string,
    expiration_date:Date,
    image:string
}

@IsNotEmpty()
gstn_detail:{
    gstn_number:string,
    expiration_date:Date,
    image:string
}
@IsNotEmpty()
pan_detail:{
    pan_number:string,
    image:string}



}
