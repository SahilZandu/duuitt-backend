import {IsNotEmpty,} from 'class-validator';
export class GstnDetailDto  {

    @IsNotEmpty()
    gstn_detail:{
        gstn_number:string,
        expiration_date:Date,
        image:string,
        completed:boolean
    }

}