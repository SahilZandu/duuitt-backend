import { Controller, Get, Post, Body, Patch, Param, Delete ,Req} from '@nestjs/common';
import { MenuGroupService } from './menu-group.service';
import { CreateMenuGroupDto } from './dto/create-menu-group.dto';
import { UpdateMenuGroupDto } from './dto/update-menu-group.dto';
import { _500_error } from 'src/common/utilities/500';

@Controller('menu-group')
export class MenuGroupController {
  constructor(private readonly menuGroupService: MenuGroupService) {}

  @Post()
  async create(@Body() createMenuGroupDto: CreateMenuGroupDto, @Req() req:any) {
     try{
      let data=  await this.menuGroupService.create(createMenuGroupDto);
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
  @Get()
  findAll() {
    return this.menuGroupService.findAll();
  }
  @Get(':id')
  async findOne(@Param('id') id: string,@Req() req:any) {
    try{
      let data = await this.menuGroupService.findOne(+id,req.user.restaurant_id);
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
  async update( @Body() updateMenuGroupDto: UpdateMenuGroupDto) {
    try{
       
     let data= await this.menuGroupService.update( updateMenuGroupDto);
     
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
  async remove(@Body() body:{menu_group_id:string,restaurant_id:any},@Req() req:any) {
    try{
      let data= await this.menuGroupService.remove(body.menu_group_id,body.restaurant_id);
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
