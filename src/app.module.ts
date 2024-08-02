import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CustomersModule } from './customers/customers.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoginModule } from './login/login.module';
import  AllEntitities  from './entities/index';
@Module({
  imports: [ TypeOrmModule.forRoot({
    type: 'mongodb',
    url:'mongodb://localhost:27017',
    host: 'localhost',
    port: 5432,
    username: 'root',
    password: 'password',
    database: 'mydatabase',
    entities: AllEntitities,
    synchronize: true,
    useUnifiedTopology: true
  }),CustomersModule, LoginModule
],
  controllers: [AppController],
  providers: [AppService],
  
})
export class AppModule {}
