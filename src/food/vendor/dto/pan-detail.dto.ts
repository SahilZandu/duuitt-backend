import {IsBoolean, IsNotEmpty,ValidateNested,Validate} from 'class-validator';
import { Type,Transform } from 'class-transformer';
import { GlobalValidation } from 'src/common/validations/validations';
class PanDto{
 
    @IsNotEmpty()
    @Validate(GlobalValidation,['IsPAN'],{message:"Invalid PAN format"})
    pan_number:string

    @IsNotEmpty()
    image:string

    @IsNotEmpty()
    @IsBoolean()
    @Transform(({ value }) => value === 'true')
    completed:boolean
    
}
export class PanDetailDto  {
    @IsNotEmpty()
    @ValidateNested()
    @Type(()=>PanDto)
    pan_detail:PanDto
    
}