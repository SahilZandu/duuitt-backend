import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ _id: false }) // Disable _id for this schema
export class GeoLocation {
  @Prop({ type: String, required: false })
  lat?: string;

  @Prop({ type: String, required: false })
  lng?: string;
}
@Schema({ collection: 'riders', timestamps: true })
export class Rider extends Document {
  @Prop({ type: Number, required: false, default: null })
  phone?: number;

  @Prop({ type: String, required: false, default: null })
  email?: string;

  @Prop({ type: String, required: false })
  password?: string;

  @Prop({ type: String, required: false })
  old_password?: string;

  @Prop({ type: Number, required: false })
  otp?: number;

  @Prop({ type: Date, required: false })
  otpExpiresAt: Date;

  @Prop({ type: String, required: false, default: null })
  name?: string;

  // @Prop({ type: String, required: false ,default:null})
  // last_name?: string;

  @Prop({ type: Date, required: false, default: null })
  date_of_birth?: Date;

  @Prop({
    type: String,
    enum: ['male', 'female', 'others'],
    required: false,
    default: null,
  })
  gender?: string;

  @Prop({ type: Date, required: false })
  last_login: Date;

  @Prop({ type: Boolean, default: true })
  is_online: boolean;

  @Prop({ type: Number, default: 0 })
  no_of_tries: number;
  @Prop({
    type: [{ title: String, address: String }],
    required: false,
  })
  addresses: { title: string; address: string };
  @Prop({
    type: {
      vehicleRegistration: {
        registrationNo: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      drivingLicense: {
        licenseNo: { type: String, required: false },
        frontSideOfDlPic: { type: String, required: false },
        backSideOfDlPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      aadhaar: {
        aadhaarNo: { type: String, required: false },
        frontSideOfAadhaarPic: { type: String, required: false },
        backSideOfAadhaarPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      panCard: {
        panCardNo: { type: String, required: false },
        frontSideOfPanCardPic: { type: String, required: false },
        backSideOfPanCardPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      registrationCertificate: {
        certificateNo: { type: String, required: false },
        frontSideOfRcPic: { type: String, required: false },
        backSideOfRcPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      vehicleInsurance: {
        insuranceNo: { type: String, required: false },
        insurancePic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      policeClearance: {
        clearanceCertificateNo: { type: String, required: false },
        pccPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
      profilePic: {
        dpPic: { type: String, required: false },
        uploadedAt: { type: Date, required: false },
        updatedAt: { type: Date, required: false },
      },
    },
    required: false,
    _id: false,
  })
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
  @Prop({
    type: { lat: String, lng: String },
    default: { lat: null, lng: null },
    _id: false,
  })
  current_location: { lat: string; lng: string };

  @Prop({ type: String, required: false })
  availability_status?: string;

  @Prop({ type: GeoLocation, required: false })
  geo_location?: GeoLocation;

  @Prop({ type: Boolean, required: false })
  is_deleted: boolean;

  @Prop({ type: Date, required: false })
  createdAt: Date;

  @Prop({ type: Date, required: false })
  updatedAt: Date;

  @Prop({ type: String, required: false, default: null })
  profile_pic?: string;

  @Prop({
    type: String,
    default: null,
    enum: ['bike', 'scooty'],
    required: false,
  })
  vehicle_type?: string = null;

  @Prop({ type: String, required: false, default: null })
  vehicle_number?: string = null;

  @Prop({ type: Boolean, required: false, default: false })
  is_profile_completed?: boolean = false;

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { vehicle_type: null, vehicle_number: null, status: '' },
  })
  vehicle_info: {
    vehicle_type: string;
    vehicle_number: string;
    status: string;
  };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: {
      license_number: null,
      expiry_date: null,
      front: null,
      back: null,
      status: '',
    },
  })
  vehicle_license: {
    license_number: string;
    expiry_date: string;
    front: string;
    back: string;
    status: string;
  };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { expiry_date: null, front: null, back: null, status: '' },
  })
  rc?: { expiry_date: string; front: string; back: string; status: string };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { aadhar_number: null, front: null, back: null, status: '' },
  })
  aadhar: {
    aadhar_number: string;
    front: string;
    back: string;
    status: string;
  };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { pan_number: null, front: null, back: null, status: '' },
  })
  pan: { pan_number: string; front: string; back: string; status: string };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { expiry_date: null, front: null, status: '' },
  })
  vehicle_insurance: { expiry_date: string; front: string; status: string };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { expiry_date: null, front: null, status: '' },
  })
  pcc: { expiry_date: string; front: string; status: string };

  @Prop({
    type: {},
    required: false,
    enum: ['pending', 'approved', 'declined'],
    default: { expiry_date: null, front: null, status: '' },
  })
  bank_detail: {
    bank_name: string;
    account_number: string;
    ifsc_scode: string;
    status: string;
  };

  @Prop({ type: String, default: null })
  device_id?: string;

  @Prop({ type: Boolean, default: false })
  isDeleted?: boolean;

  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: String, default: null })
  fcm_token: string;

  @Prop({ type: Number, default: 0 }) // Number of reviews
  review_count: number;

  @Prop({ type: Number, default: 0 }) // Average rating (calculated from all reviews)
  average_rating: number;
}

export const RiderSchema = SchemaFactory.createForClass(Rider);
