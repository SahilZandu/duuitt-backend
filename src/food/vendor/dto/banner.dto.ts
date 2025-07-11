import {
    IsArray,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    registerDecorator,
    ValidationOptions,
    ValidationArguments,
} from 'class-validator';


export function IsImageFormatArray(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: 'isImageFormatArray',
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            validator: {
                validate(value: any[], args: ValidationArguments) {
                    if (!Array.isArray(value)) return false;
                    const regex = /\.(jpg|jpeg|png|webp|gif)$/i;
                    return value.every((val) => typeof val === 'string' && regex.test(val));
                },
                defaultMessage(args: ValidationArguments) {
                    return 'Only image formats jpg, jpeg, png, webp, gif are allowed';
                },
            },
        });
    };
}
export class BannerDto {

    @IsArray()
    @IsNotEmpty({ each: true })
    @IsString({ each: true })
    @IsImageFormatArray({ message: 'Only image formats jpg, jpeg, png, webp, gif are allowed' })
    image_urls: string[];

    @IsNotEmpty()
    restaurant_id: any; // MongoDB ObjectId

    @IsOptional()
    @IsString()
    title?: string;
}
