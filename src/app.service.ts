import { Injectable } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { UserEntity } from './entities/CustomerEntity';
@Injectable()
export class AppService {
  constructor() // @InjectRepository(UserEntity)
  // private bookRepository: Repository<UserEntity>,
  {}

  getHello(): string {
    //  this.bookRepository.find().then((res)=>{
    //   console.log(res);
    //     }).catch((res)=>{

    //     });

    return 'Hello World!';
  }
}
