import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { _500_error } from 'src/common/utilities/500';
import { Public } from 'src/common/decorators/public.decorator';
import mongoose from 'mongoose';

@Controller('food-item/category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}
  @Post()
  @Public()
  async create(@Body() createCategoryDto: CreateCategoryDto) {
    try{
      
      createCategoryDto.restaurant_id=new mongoose.Types.ObjectId(createCategoryDto.restaurant_id)
      let data= await  this.categoryService.create(createCategoryDto);
      if(data=='ALREADY_EXIST'){
         return {
           statusCode:400,
           status:"success",
           data:null,
           message:"Category already exist"
         }
      }
       return {
          statusCode:200,
          status:"success",
          message:"Category created successfully",
          data:data
       }
    }
    catch(err){
     return _500_error
    }
  }

  @Post('/all')
  async findAll(@Body() body:{restaurant_id:any}) {
    try{
      let data =await this.categoryService.findAll(body);
       return {
         statusCode:200,
         data:data,
         status:"success",
         message:"Record fetched successfully"
       } 
    }
     catch(err){
       return _500_error
     }
  }

  @Post('get')
  async findOne(@Body() body:{restaurant_id:any,catgory_id:any}) {
     try{
      let data =await this.categoryService.findOne(body);
       return {
         statusCode:200,
         data:data,
         status:"success",
         message:"Record fetched successfully"
       } 
    }
     catch(err){
       return _500_error
     }

  }

  @Post('update')
  async update(@Body() updateCategoryDto: UpdateCategoryDto) {
    try{
       let data =await this.categoryService.update(updateCategoryDto);
       if(data=='ALREADY_EXIST'){
        return {
          statusCode:400,
          status:"success",
          data:null,
          message:"Category already exist"
        }
     }
      return {
         statusCode:200,
         status:"success",
         message:"Category updated successfully",
         data:data
      }
      }
    catch(err){
     return _500_error
    }

  }

  @Post('delete')
  async remove(@Body() body:{restaurant_id:any,catgory_id:any}) {
     try{
      let data =await  this.categoryService.remove(body);
      if(data){
        return {
          statusCode:200,
          status:"success",
          data:null,
          message:"Record deleted successfully"
       } 
      }
      return {
        statusCode:400,
        status:"success",
        data:null,
        message:"Record not found"
     } 

    }
     catch(err){
      return _500_error
     }

  }

  @Post('update-status')
  async updateStatus(@Body() body:{restaurant_id:any,category_id:any,status:boolean}){
   try{
       let data= await this.categoryService.updateStatus(body);
        return {
           statusCode:200,
           status:"success",
           data:data,
           message:"Category status updated successfully"
        }
   }
   catch(err){

   }
  }
}
