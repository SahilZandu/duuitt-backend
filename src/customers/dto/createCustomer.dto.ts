import { IsEmail, IsNotEmpty ,IsInt} from 'class-validator';
 export class CreateCustomerDto{

    @IsNotEmpty() 
    @IsInt()
    phone:number;
    


 }