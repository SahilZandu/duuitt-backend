import { BadRequestException, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { decryptToken } from 'src/common/utilities/encrypting_&_decrypting_token';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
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
  

    try {
        console.log("jwt strategy    paylod---",payload);
      return { 
        id: payload.sub ,
        user_type:payload.user_type,
        email: payload.email,
        phone: payload.phone,
        sub: payload.sub.toString(),
        is_online:payload.is_online,
        availability_status:payload.availability_status,
        };
    } catch (error) {
      console.log(error);
     // console.error('Error validating token:', error);
      throw new BadRequestException('Error validating token');
    }
  }
}
