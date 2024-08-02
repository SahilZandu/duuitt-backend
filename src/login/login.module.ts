import { Module } from '@nestjs/common';
import { LoginController } from './login.controller';
import { LoginService } from './login.service';
import { CustomersController } from 'src/customers/customers.controller';
import { CustomerEntity } from 'src/entities/CustomerEntity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersService } from 'src/customers/customers.service';
@Module({
  imports:[ TypeOrmModule.forFeature([CustomerEntity])],
  controllers: [LoginController,CustomersController],
  providers: [LoginService,CustomersService]
})
export class LoginModule {}
