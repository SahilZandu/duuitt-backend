import {IsNotEmpty,} from 'class-validator';
export class PanDetailDto  {
    @IsNotEmpty()
    pan_detail:{
        pan_number:string,
        image:string,
        completed:boolean
    }
    
}