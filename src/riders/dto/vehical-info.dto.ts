import { IsNotEmpty ,IsEnum, Validate} from "class-validator";
import {GlobalValidation} from "../../common/validations/validations"
export class VehicalInfo{
    
    @Validate(GlobalValidation,['IsEmpty'],{message:"Vehicle type is required"})
    @IsEnum(['two_whleeler','four_wheeler','three_wheeler'],{"message":"Vehical should be Two Wheeer , Four wheeler or Three wheeler "})
    vehicle_type:string

    @Validate(GlobalValidation,['IsEmpty'],{message:"Vehicle number is required"})
    vehicle_number:string
}