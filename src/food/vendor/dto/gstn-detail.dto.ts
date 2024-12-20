import {IsNotEmpty,} from 'class-validator';

class GstnNumber{
    @IsNotEmpty()
    gstn_number:string

    @IsNotEmpty()
    expiration_date:string
}
export class GstnDetailDto  {
    @IsNotEmpty()
    gstn_detail:{
        gstn_number:string,
        expiration_date:Date,
        image:string,
        completed:boolean
    }

}