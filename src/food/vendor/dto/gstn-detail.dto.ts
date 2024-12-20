import {IsNotEmpty,IsBoolean,ValidateNested,Validate,} from 'class-validator';
import { Type ,Transform} from 'class-transformer';
import {GlobalValidation} from "src/common//validations/validations"
export class GstnNumberDetailDto {
    @IsNotEmpty()
    @Validate(GlobalValidation,['IsGSTN'],{message:"Invalid GSTN format"})
    gstn_number: string;

    @IsNotEmpty()
    expiration_date: string;

    @IsNotEmpty()
    image: string;


    @IsNotEmpty()
    @Transform(({ value }) => value === 'true')
    @IsBoolean()
    completed: boolean;
}
export class GstnDetailDto  {

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => GstnNumberDetailDto) // This is important for class-transformer to know how to transform the nested object
    gstn_detail: GstnNumberDetailDto;

}