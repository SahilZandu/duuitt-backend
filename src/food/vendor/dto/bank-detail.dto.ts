import {IsNotEmpty,} from 'class-validator';



export class BankDetailDto  {
    @IsNotEmpty()
    bank_detail:{
        bank_name:string,
        account_number:string,
        ifsc_code:string,
        completed:boolean
    }

}