import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { decryptToken } from 'src/common/utilities/encrypting_&_decrypting_token'; // Ensure this function is implemented

interface UserRequest extends Request {
  user: any;
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async use(req: UserRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
   // console.log('🚀 ~ AuthMiddleware ~ use ~ authHeader:', authHeader);

    if (!authHeader) {
      throw new UnauthorizedException('No token provided');
    }

    const token = authHeader.split(' ')[1];
    console.log({ token });
    let decryptedToken: string;
    try {
      decryptedToken = decryptToken(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }

    const jwtSecret = this.configService.get<string>('JWT_SECRET');
   // console.log('🚀 ~ AuthMiddleware ~ use ~ jwtSecret:', jwtSecret);
    let payload: any;
    try {
      payload = this.jwtService.verify(decryptedToken, { secret: jwtSecret });
       console.log("user payload",payload);
    } catch (error) {
      throw new UnauthorizedException('Token verification failed');
    }

    const userIdFromParams = req.params.id;
    const userIdFromToken = payload.sub;

    if (userIdFromParams !== userIdFromToken) {
      throw new UnauthorizedException('User ID does not match');
    }

    // Attach the user payload to the request object for further use
    req.user = payload;

    next();
  }
}
