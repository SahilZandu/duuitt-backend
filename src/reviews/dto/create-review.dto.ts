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
  @IsEnum(['RIDE', 'PARCEL', 'FOOD'], {
    message: "Type must be either 'RIDE', 'PARCEL' or 'FOOD'",
  })
  type: 'RIDE' | 'PARCEL' | 'FOOD';

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  user_id: any;

  @IsNotEmpty()
  order_id: any;

  @IsNotEmpty()
  rider_id: any;

  @IsOptional()
  restaurant_id: any;

  @IsNotEmpty()
  review_to_rider: any;

  // Add the feedback field
  feedback?: string; // Optional field to store feedback text
}
