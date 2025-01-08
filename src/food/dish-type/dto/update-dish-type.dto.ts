import { PartialType } from '@nestjs/mapped-types';
import { CreateDishTypeDto } from './create-dish-type.dto';

export class UpdateDishTypeDto extends PartialType(CreateDishTypeDto) {}
