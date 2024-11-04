import { PartialType } from '@nestjs/mapped-types';
import { CreateRiderDto } from './create-rider.dto';

// Define the document structure
// export class DocumentDto {
//   registrationNo?: string;
//   uploadedAt?: Date;
//   updatedAt?: Date;
//   frontSideOfDlPic?: string;
//   backSideOfDlPic?: string;
//   licenseNo?: string;
//   frontSideOfAadhaarPic?: string;
//   backSideOfAadhaarPic?: string;
//   aadhaarNo?: string;
//   frontSideOfPanCardPic?: string;
//   backSideOfPanCardPic?: string;
//   panCardNo?: string;
//   frontSideOfRcPic?: string;
//   backSideOfRcPic?: string;
//   certificateNo?: string;
//   insuranceNo?: string;
//   insurancePic?: string;
//   clearanceCertificateNo?: string;
//   pccPic?: string;
// }

// Update DTO class to include the documents property
export class UpdateRiderDto extends PartialType(CreateRiderDto) {
  // documents?: {
  //   vehicleRegistration?: DocumentDto;
  //   drivingLicense?: DocumentDto;
  //   aadhaar?: DocumentDto;
  //   panCard?: DocumentDto;
  //   registrationCertificate?: DocumentDto;
  //   vehicleInsurance?: DocumentDto;
  //   policeClearance?: DocumentDto;
  // };
}
