import { ValidateNested,IsOptional, IsObject,IsEnum, Validate} from "class-validator";
import {GlobalValidation} from "../../common/validations/validations"
import { Type } from "class-transformer";
class Vehicle{
    @Validate(GlobalValidation,['IsEmpty'],{message:"Vehicle type is required"})
    @IsEnum(['bike','scooty','two_wheeler','four_wheeler','three_wheeler'],{"message":"Vehical should be bike or scooty "})
    vehicle_type:string

    @Validate(GlobalValidation,['IsEmpty'],{message:"Vehicle number is required"})
    vehicle_number:string

    @IsOptional()
    status:string
}
export class VehicalInfo{
    
@IsObject()
@ValidateNested()
@Type(() => Vehicle)
vehicle_info:Vehicle
}

