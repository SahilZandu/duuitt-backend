import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
import { Type } from "class-transformer";
class Rc{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Rc  is required"})
    @IsNotEmpty()
    expiry_date:string
    
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string

    @IsOptional()
    status:string
}
export class RcDto{
@IsObject()
@ValidateNested()
@Type(() => Rc)
rc: Rc;
}