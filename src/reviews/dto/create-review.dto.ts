import {
  IsString,
  IsInt,
  Min,
  Max,
  Length,
  IsNotEmpty,
  IsEnum,
  IsOptional,
} from 'class-validator';

export class CreateReviewDto {
  @IsOptional()
  @IsString()
  // @Length(10, 1000)
  review: string;

  @IsNotEmpty()
  @IsEnum(['RIDE', 'PARCEL', 'FOOD', 'Food-Rest'], {
    message: "Type must be either 'RIDE', 'PARCEL', 'FOOD' or 'Food-Rest'",
  })
  type: 'RIDE' | 'PARCEL' | 'FOOD' | 'Food-Rest';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  rating: number;

  @IsNotEmpty()
  user_id: any;

  @IsNotEmpty()
  order_id: any;

  @IsNotEmpty()
  rider_id: any;

  @IsOptional()
  restaurant_id: any;

  @IsOptional()
  review_to_rider: any;

  // Add the feedback field
  feedback?: string; // Optional field to store feedback text

  @IsOptional()
  images?: string[]; // Base64, file URLs, or image keys

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  taste_rating?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  packaging_rating?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  value_rating?: number;

  @IsOptional()
  @IsString()
  food_review: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  food_rating: number;
}
