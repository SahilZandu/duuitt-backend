import { IsEnum } from "class-validator";
export class RiderAvalable{

    @IsEnum(['available','occupied'],{message:"availability_status can be available,occupied"})
    availability_status:string='available';
}