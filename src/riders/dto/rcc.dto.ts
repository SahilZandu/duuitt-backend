import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";

class Rc{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Rc  is required"})
    expiry_date:string
    
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string
}
export class RcDto{
@IsObject()
@ValidateNested()
rc:Rc
}