import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { FoodItemService } from './food-item.service';
import { CreateFoodItemDto } from './dto/create-food-item.dto';
import { UpdateFoodItemDto } from './dto/update-food-item.dto';
import { Public } from 'src/common/decorators/public.decorator';
import { _500_error } from 'src/common/utilities/500';

@Controller('food-item')
export class FoodItemController {
  constructor(private readonly foodItemService: FoodItemService) {}

  
  @Post()
  async create(@Body() createFoodItemDto: CreateFoodItemDto) {
    
    try{
      let data =await this.foodItemService.create(createFoodItemDto);
      if(data=='ALREADY_EXIST'){
        return {
          statusCode:400,
          status:"success",
          data:null,
          message:"Dish already exist"
        }
      }
      return {
        statusCode:200,
        status:"success",
        data:data,
        message:"Dish created successfully"
      }

    }
    catch(err){
  
     return _500_error
    }

  
  }
  @Public()
  @Get()
  findAll() {
    return {
      statusCode:200,
      data:null,
      status:"success",
      "message":"yes"
    }
    return this.foodItemService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.foodItemService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateFoodItemDto: UpdateFoodItemDto) {
    return this.foodItemService.update(+id, updateFoodItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.foodItemService.remove(+id);
  }
}
