import {IsNotEmpty,IsEnum} from "class-validator"
export class RiderAcceptOrderDto{
@IsNotEmpty()
@IsEnum(['pending', 'accepted', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, accepted, rejected, delivered'"})
status: string;


@IsNotEmpty()
parcel_id:string
}