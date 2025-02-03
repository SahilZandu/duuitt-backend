import {GlobalValidation} from "src/common/validations/validations"
import { Validate,IsOptional,Length,ValidateIf,IsEnum,IsNumberString} from "class-validator"
import { Transform } from 'class-transformer';
export class VendorProfileDto{

    @IsOptional()
    @Validate(GlobalValidation,['IsEmpty'],{message:"Vendor name is required"})
    name:string

    @IsOptional()
    @Validate(GlobalValidation,['IsEmail'],{"message":"Email format is incorrect"})
    email:string

    @IsOptional()
    @Transform(({ value }) => Number(value))
    @Validate(GlobalValidation,['IsNumber'],{"message":"Phone number should be in number"})
    phone:number    
    
    @IsOptional()    
    @Validate(GlobalValidation,['IsDateString'],{message:"Date of birth should be in YYYY-mm-dd hh:ii:ss format"})
    date_of_birth:string
    
    @IsOptional()
    @IsEnum(['male','female','others'],{message:"Gender should be in male, female or others"})
    gender:string

    @IsOptional()
    profile_pic?:string

    @IsOptional()
    is_active:boolean

    @IsOptional()
    restaurant_name:string

    @IsOptional()
    password:string



}