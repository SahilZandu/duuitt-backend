import {GlobalValidation} from "../../common/validations/validations"
import { Validate,IsOptional,Length,ValidateIf,IsEnum} from "class-validator"
export class CustomerProfileDto{

    @Validate(GlobalValidation,['IsEmpty'],{message:"Customer name is required"})
    name:string

//    @ValidateIf(o=> !o.hasOwnProperty('phone'))
    @Validate(GlobalValidation,['IsEmail'],{"message":"Email format is incorrect"})
    email:string


//    @ValidateIf(o => !o.hasOwnProperty('email'))
    @Validate(GlobalValidation,['IsNumber'],{"message":"Phone number should be in number"})
    //@Length(10,11)
    phone:number    
    
    
    @Validate(GlobalValidation,['IsDateString'],{message:"Date of birth should be in YYYY-mm-dd hh:ii:ss format"})
    date_of_birth:string

    @IsEnum(['male','female','others'],{message:"Gender should be in male, female or others"})
    gender:string

    @IsOptional()
    profile_pic?:string


}