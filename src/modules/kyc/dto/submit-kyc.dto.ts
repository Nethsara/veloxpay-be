import { IsString, IsNotEmpty, IsDateString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentType } from '../entities/kyc-profile.entity';

export class SubmitKycDto {
  @ApiProperty({
    description: 'First name',
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({
    description: 'Last name',
    example: 'Doe',
  })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({
    description: 'Date of birth',
    example: '1990-01-01',
  })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({
    description: 'Nationality',
    example: 'US',
  })
  @IsString()
  @IsNotEmpty()
  nationality: string;

  @ApiProperty({
    description: 'Document type',
    enum: DocumentType,
    example: DocumentType.PASSPORT,
  })
  @IsEnum(DocumentType)
  documentType: DocumentType;

  @ApiProperty({
    description: 'Document number',
    example: 'A1234567',
  })
  @IsString()
  @IsNotEmpty()
  documentNumber: string;

  @ApiPropertyOptional({
    description: 'Document URLs',
    example: {
      front: 'https://example.com/front.jpg',
      back: 'https://example.com/back.jpg',
      selfie: 'https://example.com/selfie.jpg',
    },
  })
  @IsOptional()
  @IsObject()
  documentUrls?: {
    front?: string;
    back?: string;
    selfie?: string;
  };
}

