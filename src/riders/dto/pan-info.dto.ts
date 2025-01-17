import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
import { Type } from "class-transformer";
class Pan{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Pan number is required"})
    pan_number:string
    
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string

    @IsOptional()
    status:string
}
export class PanDto{
@IsObject()
@ValidateNested()
@Type(()=>Pan)
pan:Pan
}