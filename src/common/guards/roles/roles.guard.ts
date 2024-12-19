import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import {Role} from '../../Enums/role.enum'
import {ROLES_KEY} from "../../decorators/roles/roles.decorator"
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(
    context: ExecutionContext,
  ): any {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // if (!requiredRoles) {
    //   return true;
    // }
    const { user } = context.switchToHttp().getRequest();
   // console.log(requiredRoles,user);
    //console.log("user in guard", user);
    return requiredRoles.includes(user.user_type)

  }
}
