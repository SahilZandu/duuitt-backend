import { BadRequestException, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Customer } from 'src/customer/entities/customer.entity';
import { Repository } from 'typeorm';
import { decryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) {
    super({
      jwtFromRequest: (req) => {
        // Extract the token from the request
        const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
        // Decrypt the token here
        return decryptToken(token);
      },
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
      passReqToCallback: true, // Enable request object access
    });
  }

  async validate(req: any, payload: any) {
    console.log('payload at the time of validating jwt token -- ', payload);
    try {
      return { id: payload.sub };
    } catch (error) {
      console.error('Error validating token:', error);
      throw new BadRequestException('Error validating token');
    }
  }
}
