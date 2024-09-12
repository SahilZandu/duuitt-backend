import { IsNotEmpty, IsNumber,IsOptional,Validate ,IsEnum} from "class-validator";
import { GlobalValidation } from "src/common/validations/validations";
export class CustomerAddressDto{

    @IsNotEmpty()
    title:string

    @IsNotEmpty()
    name:string

    @IsNotEmpty()
    @Validate(GlobalValidation,['IsNumber'],{"message":"Phone number should be number"})
    phone:number

    @IsNotEmpty()
    address:string

    @IsOptional()
    landmark?:string

    @IsNotEmpty()
    @IsEnum(['add','update','delete'],{message:"type can be add,edit,delete"})
    type:string

}