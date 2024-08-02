import { Controller,Get,Post ,Body} from '@nestjs/common';
import {LoginService} from './login.service'
import { CreateCustomerDto } from 'src/customers/dto/createCustomer.dto';
@Controller('login')
export class LoginController {
  constructor(private loginService:LoginService){}
  @Post()
  login(@Body() createCustomerDto:CreateCustomerDto){
    return this.loginService.login(createCustomerDto);
  }


}
