// src/auth/customer-auth.service.ts
import { BadRequestException, Injectable ,forwardRef,Inject} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CustomerService } from '../customer/customer.service';
import { decryptPassword } from 'src/common/utilities/encrypting_&_decrypting_password';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer } from 'src/customer/schemas/customer.schema';
import { Rider } from 'src/riders/entities/rider.schema';
import { RidersService } from 'src/riders/riders.service';
import { encryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Rider.name)
    private readonly riderModel: Model<Rider>,
    @Inject(forwardRef(() => CustomerService))
    private readonly customerService: CustomerService,
    @Inject(forwardRef(() => RidersService))
    private readonly riderService: RidersService,
    private readonly jwtService: JwtService,
  ) {}
  async validateCustomerByPhone(type: string, phone: number): Promise<any> {
    if (type === 'customer') {
      const customer = await this.customerService.findOneByPhone(phone);
      if (customer) {
        const { password, ...result } = customer;
        return customer;
      }
    } else if (type === 'rider') {
      const rider = await this.riderService.findOneByPhone(phone);
      if (rider) {
        // Returning the rider without the password
        const { password, ...result } = rider;
         return rider;
        //return result;
      }
    }
    return null;
  }
  async validateCustomerByEmail(type: string,email: string,password: string,): Promise<any> {
    if (type === 'customer') {
      const customer = await this.customerService.findOneByEmail(email);
      if (customer &&(await this.validatePassword(customer.password, password))) {
        // Returning the customer without the password
        const { password, ...result } = customer;
        return result;
      }
    } else if (type === 'rider') {
      const rider = await this.riderService.findOneByEmail(email);
      if (rider && (await this.validatePassword(rider.password, password))) {
        // Returning the rider without the password
        const { password, ...result } = rider;
        return result;
      }
    }
    return null;
  }
  private async validatePassword(
    storedPassword: string,
    providedPassword: string,
  ): Promise<boolean> {
    const decryptedPassword: string = await decryptPassword(
      storedPassword,
      providedPassword,
    );
    return providedPassword === decryptedPassword;
  }
  async login(req: any) {
    
    try{
       console.log("login body----", req.body);
      if (req.body.type === 'customer') {
         const customer = req.user._doc ?req.user._doc: req.user;

         const payload = {
           email: customer.email,
           phone: customer.phone,
           sub: customer._id.toString(),
           type: req.body.type,
           data:customer
           
         };
         let token: string =  this.jwtService.sign(payload,{secret:process.env.JWT_SECRET||'1234'});
         token = encryptToken(token);
        
         let output =await this.customerModel.updateOne(
           {
             [customer.phone ? 'phone' : 'email']:
               customer.phone || customer.email,
           },
           { lastLogin: new Date(),geo_location:req.body.geo_location },
         );
         return token;
       } 
       else if (req.body.type === 'rider') {
         const rider =  req.user._doc ?req.user._doc: req.user;
        //  if (rider.isLoggedIn) {
        //    throw new BadRequestException('You are already logged in');
        //  }
         console.log(rider._id)
         const payload = {
           email: rider.email,
           phone: rider.phone,
           sub: rider._id.toString(),
           type: req.body.type,
         };
         console.log("rider --payload",payload);
         let token: string =  this.jwtService.sign(payload,{secret:process.env.JWT_SECRET||'1234'});
         token = encryptToken(token);
         await this.riderModel.updateOne(
           {
             [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
           },
           { lastLogin: new Date(), geo_location:req.body.geo_location },
         );
         req.user.token = token;
         return  token
         
       }
    }
    catch(error){
      console.log("myerror ",error);
      return {
         "statusCode":500,
         "data":error,
         "status":"faliure",
         "message":error
      }
    }

  }
}
