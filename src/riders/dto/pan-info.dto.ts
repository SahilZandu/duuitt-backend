import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";

class Pan{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Aadhar number is required"})
    pan_number:string
    
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string
}
export class PanDto{
@IsObject()
@ValidateNested()
pan:Pan
}