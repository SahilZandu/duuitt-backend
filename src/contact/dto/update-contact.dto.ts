// src/contact/dto/update-contact.dto.ts
import { IsEmail, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateContactDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @Matches(/^\+\d{10,13}$/, {
    message: 'Phone number must start with + and contain 10 to 13 digits',
  })
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @Matches(/^\+\d{10,13}$/, {
    message: 'WhatsApp number must start with + and contain 10 to 13 digits',
  })
  whatsapp_number?: string;
}
