import {IsNotEmpty,IsBoolean,ValidateNested,Validate,} from 'class-validator';
import { Type } from 'class-transformer';
import {GlobalValidation} from "src/common//validations/validations"
export class GstnNumberDetailDto {
    @IsNotEmpty()
    @Validate(GlobalValidation,['ISGSTN'],{message:"Invalid GSTN format"})
    gstn_number: string;

    @IsNotEmpty()
    expiration_date: Date;

    @IsNotEmpty()
    image: string;

    @IsNotEmpty()
    @IsBoolean()
    completed: boolean;
}
export class GstnDetailDto  {
    @IsNotEmpty()
    @IsNotEmpty()
    @ValidateNested()
    @Type(() => GstnNumberDetailDto) // This is important for class-transformer to know how to transform the nested object
    gstn_detail: GstnNumberDetailDto;

}