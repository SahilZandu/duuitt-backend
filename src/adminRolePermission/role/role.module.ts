import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Role, RoleSchema } from './entities/role.entity';
import {
  Permission,
  PermissionSchema,
} from '../permission/entities/permission.entity';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { AdminSchema } from 'src/admin/entities/admin.entity';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Role.name, schema: RoleSchema },
      { name: Permission.name, schema: PermissionSchema },
      { name: 'Admin', schema: AdminSchema },
    ]),
  ],
  controllers: [RoleController],
  providers: [RoleService],
  exports: [RoleService],
})
export class RoleModule {}
