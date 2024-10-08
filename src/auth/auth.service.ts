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
import {Vendor} from "src/food/vendor/entities/vendor.schema"
import { VendorService } from 'src/food/vendor/vendor.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Rider.name)
    private readonly riderModel: Model<Rider>,
    @Inject(forwardRef(() => CustomerService))
    private readonly customerService: CustomerService,
    @Inject(forwardRef(() => RidersService))
    private readonly riderService: RidersService,
    @InjectModel(Vendor.name)
    private readonly vendorModel:Model<Vendor>,
    @Inject(forwardRef(() => VendorService))
    private readonly vendorService: VendorService,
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
      
      if (req.body.type === 'customer') {
         const customer = req.user._doc ?req.user._doc: req.user;

         const payload = {
           email: customer.email,
           phone: customer.phone,
           sub: customer._id.toString(),
           user_type: req.body.type,
          
           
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
         req.user.token = token;
         req.user_type=payload.user_type
         return customer;
       } 
       else if (req.body.type === 'rider') {
         const rider =  req.user._doc ?req.user._doc: req.user;
         const payload = {
           email: rider.email,
           phone: rider.phone,
           sub: rider._id.toString(),
           id:rider._id.toString(),
           user_type: req.body.type
         };
         let token: string =  this.jwtService.sign(payload,{secret:process.env.JWT_SECRET||'1234'});
         token = encryptToken(token);
        let up= await this.riderModel.updateOne(
           {
             [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
           },
           { lastLogin: new Date(), geo_location:req.body.geo_location },
         );
         req.user.token = token;
         req.user_type=payload.user_type
         return  rider
         
       }
      //  else if(req.body.type === 'vendor'){
      //   const rider =  req.user._doc ?req.user._doc: req.user;
      //   const payload = {
      //     email: rider.email,
      //     phone: rider.phone,
      //     sub: rider._id.toString(),
      //     id:rider._id.toString(),
      //     user_type: req.body.type
      //   };
      //   let token: string =  this.jwtService.sign(payload,{secret:process.env.JWT_SECRET||'1234'});
      //   token = encryptToken(token);
      //  let up= await this.vendorModel.updateOne(
      //     {
      //       [rider.phone ? 'phone' : 'email']: rider.phone || rider.email,
      //     },
      //     { lastLogin: new Date(), geo_location:req.body.geo_location },
      //   );
      //   req.user.token = token;
      //   req.user_type=payload.user_type
      //   return  rider
      //  }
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
