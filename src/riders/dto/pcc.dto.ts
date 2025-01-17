import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
import { Type } from "class-transformer";
 class Pcc{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Expiry date is required"})
    expiry_date:string
    
    @IsOptional()
    front:string

    @IsOptional()
    status:string

}
export class Pc{
@IsObject()
@ValidateNested()
@Type(()=>Pcc)
pcc:Pcc
}