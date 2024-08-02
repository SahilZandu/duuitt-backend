import { Injectable } from '@nestjs/common';
import { CustomerEntity } from 'src/entities/CustomerEntity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
@Injectable()
export class CustomersService {

    constructor(
        @InjectRepository(CustomerEntity)
        private readonly userRepository: Repository<CustomerEntity>,
      ) {}
       findAll() {
         this.userRepository.find().then((res)=>{
           console.log(res);
           return "test customers";
        }).catch(()=>{

        });
        return "okk";
      }

    
}
