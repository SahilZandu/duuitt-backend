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
                    if (value.length > 5) return false;

                    const imageRegex = /\.(jpg|jpeg|png|webp)$/i;
                    const gifRegex = /\.gif$/i;

                    let allImages = true;
                    let allGifs = true;

                    for (const val of value) {
                        if (typeof val !== 'string') return false;
                        if (!imageRegex.test(val)) allImages = false;
                        if (!gifRegex.test(val)) allGifs = false;
                    }

                    // Must be either all images or all gifs
                    return allImages || allGifs;
                },
                defaultMessage(args: ValidationArguments) {
                    return 'You can upload a maximum of 5 files. All files must be either GIFs or image formats (jpg, jpeg, png, webp). Mixing formats is not allowed.';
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
            'You can upload a maximum of 5 files. All files must be either GIFs or image formats (jpg, jpeg, png, webp). Mixing formats is not allowed.',
    })
    image_urls: string[];

    @IsOptional()
    @IsString()
    title?: string;
}

