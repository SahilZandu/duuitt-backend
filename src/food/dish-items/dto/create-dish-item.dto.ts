import { IsNotEmpty,IsOptional,IsEnum ,IsBoolean} from "class-validator";
import { Transform } from 'class-transformer';
export class CreateDishItemDto {

     @IsOptional()
     dish_item_id:any

     @IsOptional()
     vendor_id?:string

     @IsNotEmpty()
     restaurant_id?: any;
 
     @IsOptional()
     dish_category_id?: any;
 
     @IsNotEmpty()
     name: string;
 
     @IsOptional()
     title: string;

     @IsOptional()
     image?:string

     @IsOptional()
     veg_nonveg: string

     @IsNotEmpty()
     description: string;
 
     @IsNotEmpty()
     base_price: string;
 
     @IsNotEmpty()
     selling_price: string;
 
     @IsOptional()
     @IsEnum(['full_time', 'partial_time'])
     product_timing: string;
 
     @IsOptional()
     @IsEnum(['simple', 'variable'])
     product_type: string;
 
     @IsNotEmpty()
//     @IsEnum(['active', 'inactive'])
     status: boolean;

     @IsOptional()
     tag:string

     @IsOptional()
     default_quantity:number

     @IsOptional()
     recomended:string

     @IsOptional()
     @IsBoolean()
     @Transform(({ value }) => value === 'true')
     in_stock:boolean
     @IsOptional()
     variants:[
          {group:string,
               variant:[{name:string,price:number,position:number}],
          }  ]
     @IsOptional()
     combinations:[]
}
