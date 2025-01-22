import { Controller, Get, Post, Body, Patch, Param, Delete ,Req} from '@nestjs/common';
import { DishCategoryService } from './dish-category.service';
import { CreateDishCategoryDto } from './dto/create-dish-category.dto';
import { UpdateMenuGroupDto } from './dto/update-dish-category.dto';
import { _500_error ,getObjectId} from 'src/common/utilities/500';

@Controller('dish-category')
export class DishCategoryController {
  constructor(private readonly dishcategoryService: DishCategoryService) {}

  @Post()
  async create(@Body() createMenuGroupDto: CreateDishCategoryDto, @Req() req:any) {
     try{
      createMenuGroupDto.restaurant_id=getObjectId(createMenuGroupDto.restaurant_id);
      let data=  await this.dishcategoryService.create(createMenuGroupDto);
      if(data=='ALREADY_EXIST'){
        return {
          statusCode:400,
          data:null,
          message:"Menu already exist",
          status:"success"
       }  
      } 
      return {
          statusCode:200,
          data:data,
          message:"Menu created successfully",
          status:"success"
       } 
    }
     catch(err){
      console.log(err)
       return _500_error
     }

  }
  @Get('all')
  async findAll(@Req() req:any) {
     try{
      let data= await this.dishcategoryService.findAll(req.user.id);       
      return {
          statusCode:200,
          status:"success",
          data:data,
          message:"All Categories fetched"
      } 
    }
     catch(err){
      return _500_error
     }

  }
  @Get(':id')
  async findOne(@Param('id') id: string,@Req() req:any) {
    try{
      let data = await this.dishcategoryService.findOne(+id,req.user.restaurant_id);
       return{
          statusCode:200,
          status:"success",
          data:data,
          message:"Menu group fetched successfully"
       }
    }
    catch(err){
     return _500_error;
    }

  }
  @Post('update')
  async update( @Body() updateMenuGroupDto: UpdateMenuGroupDto,@Req() req:any) {
    try{
      updateMenuGroupDto.restaurant_id=getObjectId(updateMenuGroupDto.restaurant_id);
     let data= await this.dishcategoryService.update( updateMenuGroupDto);
     
     return {
         statusCode:data?200:400,
         status:"success",
         data:data?data:null,
         message:data?"Menu updated successfully":"Menu not found"
      }
    }
    catch(err){
     return _500_error
    }
  }
  @Post('/delete')
  async remove(@Body() body:{menu_id:string,restaurant_id:any},@Req() req:any) {
    try{
      let data= await this.dishcategoryService.remove(body.menu_id,body.restaurant_id,req.user.id);
      return {
          statusCode:200,
          status:"success",
          data:data,
          messsage:"Menu group deleted successfully"
      }
    }
    catch(err){
     return _500_error
    }
    
  }
}
