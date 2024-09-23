import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
import { Type } from "class-transformer";
class License{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"License number is required"})
    license_number:string
    
    @Validate(GlobalValidation,['IsEmpty'],{message:" Date of birth is required"}) 
    @Validate(GlobalValidation,['isDate'],{message:"Date of birth should be in yyyy-mm-dd format"})
    date_of_birth:string
   
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string
}
export class VehicleLicenseDto{
@IsObject()
@ValidateNested()
@Type(()=>License)
license:License
}