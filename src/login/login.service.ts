import { Injectable,Body ,Post,HttpStatus,HttpException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomerEntity } from '../entities/CustomerEntity';
import { CreateCustomerDto } from 'src/customers/dto/createCustomer.dto';
@Injectable()
export class LoginService {
    constructor(@InjectRepository(CustomerEntity) private customerRepository: Repository<CustomerEntity>){

    }
    @Post()
    async login(createCustomerDto:CreateCustomerDto){
        try{
           let phone= await this.customerRepository.findOneBy({phone:createCustomerDto.phone})
           if(phone){
              
           }
           else{
            phone =await  this.customerRepository.save(createCustomerDto);
            return phone ;   
        }
           
        }
        catch(e){
            throw new HttpException({
                status: HttpStatus.INTERNAL_SERVER_ERROR,
                error: 'Something Went Wrong',
              },HttpStatus.INTERNAL_SERVER_ERROR);
        }

    }
}
