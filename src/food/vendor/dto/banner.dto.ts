import {
    IsArray,
    IsNotEmpty,
    IsOptional,
    IsString,
    registerDecorator,
    ValidationOptions,
    ValidationArguments,
    IsDateString,
} from 'class-validator';

/**
 * Custom decorator to validate an array of image URLs:
 * - Max 5 entries
 * - Must be strings
 * - Must be valid image formats: .jpg, .jpeg, .png, .webp, .gif
 */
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
                    if (value.length > 5) return false;

                    const allowedFormats = /\.(jpg|jpeg|png|webp|gif)$/i;

                    return value.every(
                        (val) =>
                            typeof val === 'string' &&
                            allowedFormats.test(val),
                    );
                },
                defaultMessage(args: ValidationArguments) {
                    return 'You can upload a maximum of 5 files. Only image formats (jpg, jpeg, png, webp, gif) are allowed.';
                },
            },
        });
    };
}

export class BannerDto {
    @IsArray()
    @IsNotEmpty({ each: true })
    @IsString({ each: true })
    @IsImageFormatArray({
        message:
            'You can upload a maximum of 5 files. Only image formats (jpg, jpeg, png, webp, gif) are allowed.',
    })
    image_urls: string[];

    @IsOptional()
    @IsString()
    title?: string;

    @IsOptional()
    @IsDateString({}, {
        message: 'expireAt must be a valid ISO date string',
    })
    expireAt?: string;
}
