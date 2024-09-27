import { IsEmail, IsEnum, IsNotEmpty } from "class-validator";
export class MatchOtpDto{

    @IsNotEmpty()
    parcel_id:string

    @IsEnum(['sender_otp','receiver_otp'])
    type:string

    @IsNotEmpty()
    otp:number
    

}