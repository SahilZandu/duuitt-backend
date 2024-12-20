import {IsNotEmpty,} from 'class-validator';


class BankDto{
 
    @IsNotEmpty()
    bank_name:string

    

}
export class BankDetailDto  {
    @IsNotEmpty()
    bank_detail:{
        bank_name:string,
        account_number:string,
        ifsc_code:string,
        completed:boolean
    }

}