import { Entity, Column, ObjectIdColumn, ObjectId } from 'typeorm';

@Entity('riders')
export class Rider {
  @ObjectIdColumn()
  _id: ObjectId;

  @Column()
  phone: string;

  @Column({ type: 'string', nullable: true })
  email?: string;

  @Column({ type: 'string', nullable: true })
  password?: string;

  @Column({ type: 'number' })
  otp?: number;

  @Column({ type: 'date', nullable: true })
  otpExpiresAt: Date;

  @Column({ type: 'string', nullable: true })
  firstName?: string;

  @Column({ type: 'string', nullable: true })
  lastName?: string;

  @Column({ type: 'date', nullable: true })
  birthDate?: Date;

  @Column({ type: 'date', nullable: true })
  lastLogin: Date;

  @Column({ type: 'boolean', default: false })
  isAvailable: boolean;

  @Column({ type: 'number', nullable: true })
  noOfTries: number;

  // Combined Documents JSON field
  @Column({ type: 'json', nullable: true })
  documents?: {
    vehicleRegistration?: {
      registrationNo?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    drivingLicense?: {
      licenseNo?: string;
      frontSideOfDlPic?: string;
      backSideOfDlPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    aadhaar?: {
      aadhaarNo?: string;
      frontSideOfAadhaarPic?: string;
      backSideOfAadhaarPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    panCard?: {
      panCardNo?: string;
      frontSideOfPanCardPic?: string;
      backSideOfPanCardPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    registrationCertificate?: {
      certificateNo?: string;
      frontSideOfRcPic?: string;
      backSideOfRcPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    vehicleInsurance?: {
      insuranceNo?: string;
      insurancePic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    policeClearance?: {
      clearanceCertificateNo?: string;
      pccPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
    profilePic?: {
      dpPic?: string;
      uploadedAt?: Date;
      updatedAt?: Date;
    };
  };

  @Column({ type: 'date', nullable: true })
  createdAt: Date;

  @Column({ type: 'date', nullable: true })
  updatedAt: Date;
}
