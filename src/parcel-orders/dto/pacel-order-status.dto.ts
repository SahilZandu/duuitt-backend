import { IsEnum, Validate ,IsMongoId, IsNotEmpty} from 'class-validator';
import { GlobalValidation } from '../../common/validations/validations';

export class ParceOrderStatusDto{

    @IsNotEmpty()
    _id: string;
    
    @IsNotEmpty()
    rider_id:string

    @IsEnum(['pending', 'accepted','picked', 'rejected', 'delivered'],{message:"Status must be one of the following values: pending, accepted, rejected, delivered'"})
    status?: string;

   
}