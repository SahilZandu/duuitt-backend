import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Permission } from './entities/permission.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionService {
  constructor(
    @InjectModel(Permission.name) private permissionModel: Model<Permission>,
  ) {}

  async create(createPermissionDto: CreatePermissionDto): Promise<Permission> {
    const existing = await this.permissionModel.findOne({
      name: createPermissionDto.name,
    });
    if (existing) {
      throw new BadRequestException('Permission already exists');
    }

    const permission = new this.permissionModel(createPermissionDto);
    return permission.save();
  }

  async findAll() {
    return this.permissionModel.find();
  }

  async edit(id: string){
     const permission =  await this.permissionModel.findById(id);
     if(!permission){
       return {
        statusCode: 404,
        status: 'failure',
        message: 'Permission not found',
       }
     }
     return {
      statusCode: 200,
      status: 'success',
      data: permission,
      message: 'Permission fetched successfully',
     }
  }

  async update(id: string, updatePermissionDto: UpdatePermissionDto) {
    const permission = await this.permissionModel.findById(id);
    if (!permission) {
      return {
        statusCode: 404,
        status: 'failure',
        message: 'Permission not found',
      };
    }

    // Check if name is being updated and if it already exists
    if (updatePermissionDto.name) {
      const existing = await this.permissionModel.findOne({
        name: updatePermissionDto.name,
        _id: { $ne: id },
      });
      if (existing) {
        return {
          statusCode: 400,
          status: 'failure',
          message: 'Permission name already exists',
        };
      }
    }

    // Update fields
    Object.keys(updatePermissionDto).forEach((key) => {
      permission[key] = updatePermissionDto[key];
    });

    await permission.save();

    return {
      statusCode: 200,
      status: 'success',
      message: 'Permission updated successfully',
      data: permission,
    };
  }

   async delete(id: string){
     const permission = await this.permissionModel.findByIdAndDelete(id);
     if(!permission){
      return {
         statusCode: 404,
         status: 'failure',
         message: 'Permission not found',
         data: null,
      }
     }
      return {
         statusCode: 200,
         status: 'success',
         message: 'Permission deleted successfully',
         data: permission,
      }
   }
}
