import { Controller,Get,Post } from '@nestjs/common';
import {CustomersService} from './customers.service'
@Controller('customer')
export class CustomersController {
 constructor(private customersService:CustomersService){

 }
  @Get()
  findAll(){
    return  this.customersService.findAll();
  }
  @Post('/login')
  register(){
    
  }
}
