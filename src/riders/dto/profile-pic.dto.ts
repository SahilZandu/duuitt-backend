import { IsOptional } from "class-validator";
export class ProfilePicDto{
    
    @IsOptional()
    profile_pic:string
}