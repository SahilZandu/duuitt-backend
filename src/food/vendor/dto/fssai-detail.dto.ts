import {IsNotEmpty,} from 'class-validator';
export class FssaiDetailDto  {

  @IsNotEmpty()
fssai_detail:{
    account_number:string,
    expiration_date:Date,
    image:string,
    completed:boolean
}
}