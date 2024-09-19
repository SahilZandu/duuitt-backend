import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";

class License{

    @Validate(GlobalValidation,['IsEmpty'],{"message":""})
    license_number:string
    
    @Validate(GlobalValidation,['IsEmpty'],{message:""}) 
    @Validate(GlobalValidation,['isDate'],{message:""})
    date_of_birth:string
   
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string
}
export class VehicleLicenseDto{

//@IsObject()
//@ValidateNested()
@IsOptional()
license:License


}