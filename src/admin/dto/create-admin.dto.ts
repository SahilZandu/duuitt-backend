import { IsEmail, IsNotEmpty, IsOptional } from 'class-validator';
export class CreateAdminDto {
  @IsNotEmpty({ message: 'Name is required' })
  name: string;

  @IsEmail({}, { message: 'Valid email is required' })
  email: string;

  @IsNotEmpty({ message: 'Password is required' })
  password: string;

  @IsNotEmpty({ message: 'Phone number is required' })
  phone: string;

  @IsOptional()
  role?: string; // optional now

  @IsOptional()
  isActive?: boolean;
}
