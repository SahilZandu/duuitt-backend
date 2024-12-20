import {IsNotEmpty,IsBoolean,ValidateNested,Validate} from 'class-validator';
import{Transform,Type} from "class-transformer"
import { GlobalValidation } from 'src/common/validations/validations';

class BankDto{
 
    @IsNotEmpty()
    bank_name:string
    
    @IsNotEmpty()
    @Validate(GlobalValidation,['IsAccount'],{message:"Invalid account number format"})
    account_number:string

    @IsNotEmpty()
    @Validate(GlobalValidation,['IsIFSC'],{"message":"Invalid IFSC format"})
    ifsc_code:string
    
    @IsNotEmpty()
    @Transform(({ value }) => value === 'true')
    @IsBoolean()
    completed:boolean

}
export class BankDetailDto  {
    @IsNotEmpty()
    @ValidateNested()
    @Type(()=>BankDto)
    bank_detail:BankDto

}