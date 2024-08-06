import { BadRequestException, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Repository } from 'typeorm';
import { ObjectId } from 'mongodb';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      passReqToCallback: true, // Enable request object access
    });
  }

  async validate(req: any, payload: any) {
    console.log('jwt service is getting verified here', payload.sub);

    // Extract the token from the request header
    const token = req.headers.authorization.split(' ')[1];
    console.log('Token:', token);

    try {
      const customer = await this.customerRepository.findOne({
        where: { _id: new ObjectId(payload.sub) },
      });

      console.log('Querying customer with _id:', payload.sub);
      console.log('Customer result:', customer);

      if (token && token === customer.token) {
        return { id: payload.sub };
      } else {
        throw new BadRequestException('Invalid token');
      }
    } catch (error) {
      console.error('Error validating token:', error);
      throw new BadRequestException('Error validating token');
    }
  }
}
