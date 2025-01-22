import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CategoryFoodService } from './category-food-item.service';
import { CreateCategoryFoodDto } from './dto/create-category-food-item.dto';
import { UpdateCategoryFoodDto } from './dto/update-category-food-item.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('category-food-item')
export class CategoryFoodController {
  constructor(private readonly categoryFoodService: CategoryFoodService) {}

  @Post()
  async create(@Body() createCategoryFoodDto: CreateCategoryFoodDto) {
     try{
      let data= await this.categoryFoodService.create(createCategoryFoodDto);       
       return {
          statusCode:200,
          data:data,
          status:"success",
          message:"Food item added in category successfully"
       } 
    }
     catch(err){
      console.log(err)
       return _500_error
     }


  }

  @Post('/all')
  async findAll(@Body() body:{restaurant_id:any}) {
     try{
      let data= await this.categoryFoodService.findAll(body.restaurant_id);
      return {
         statusCode:"200",
         status:"success",
         data:data,
         message:"Records fetched successfully"
      } 
    }
     catch(err){

     }


  }

  @Post('of-group')
  async findOne(@Body() body:{restaurant_id:any,category_id:any}) {
    if(!body.restaurant_id && !body.category_id){
      return {
        statusCode:400,
        status:"success",
        data:null,
        message:"Restaurant id and Category id required"
     }
    }
    let data= await this.categoryFoodService.findOne(body.restaurant_id,body.category_id);
    try{
      return {
        statusCode:200,
        status:"success",
        data:data && data[0]?data[0]:[],
        message:"Records fetched successfully"
     }

    }
    catch(err){
      console.log(err);
      return _500_error
    }
  }

  @Patch('/update')
  update(@Body() updateCategoryFoodDto: CreateCategoryFoodDto) {
    return this.categoryFoodService.update( updateCategoryFoodDto);
  }

  @Post('/delete')
  async deleteCategoryFoodItem(@Body() body:any) {
    try{
        if(!body.food_category_id && !body.restaurant_id && !body.food_item_id){
           return {
             statusCode:400,
             status:"success",
             data:null,
             message:"Food category id/Restaurant id/Food item id is required"
           }
        }
        let data= await  this.categoryFoodService.remove(body.restaurant_id,
          body.category_id,body.food_item_id);
        return {
         statusCode:200,
         data:data,
         status:"success",
         message:"Record deleted successfully"
        }

    }
    
    catch(err){
      return _500_error
    }
    
  }
  
}
