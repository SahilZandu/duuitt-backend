import { IsEnum } from "class-validator";
export class RiderAvailableDto{

    @IsEnum(['available','occupied'],{message:"availability_status can be available,occupied"})
    availability_status:string='available';
}