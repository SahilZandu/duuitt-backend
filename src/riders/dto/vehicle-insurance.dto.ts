import { IsNotEmpty, IsObject, IsOptional, Validate, ValidateNested } from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";

class Vehicle{

    @Validate(GlobalValidation,['IsEmpty'],{"message":"Expiry is required"})
    expiry_date:string
    
    @IsOptional()
    front:string
   
    @IsOptional()
    back:string
}
export class VehicleInsuranceDto{
@IsObject()
@ValidateNested()
vehicle_indurance:Vehicle
}