import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ _id: false })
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

  @Prop({ type: [{ title: String, address: String }], required: false })
  addresses: { title: string; address: string };

  @Prop({
    type: {
      vehicleRegistration: {
        registrationNo: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      drivingLicense: {
        licenseNo: { type: String },
        frontSideOfDlPic: { type: String },
        backSideOfDlPic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      aadhaar: {
        aadhaarNo: { type: String },
        frontSideOfAadhaarPic: { type: String },
        backSideOfAadhaarPic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      panCard: {
        panCardNo: { type: String },
        frontSideOfPanCardPic: { type: String },
        backSideOfPanCardPic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      registrationCertificate: {
        certificateNo: { type: String },
        frontSideOfRcPic: { type: String },
        backSideOfRcPic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      vehicleInsurance: {
        insuranceNo: { type: String },
        insurancePic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
      // policeClearance: {
      //   clearanceCertificateNo: { type: String },
      //   pccPic: { type: String },
      //   uploadedAt: { type: Date },
      //   updatedAt: { type: Date },
      //   reason: { type: String },
      //   status: { type: String },
      // },
      profilePic: {
        dpPic: { type: String },
        uploadedAt: { type: Date },
        updatedAt: { type: Date },
        reason: { type: String },
        status: { type: String },
      },
    },
    required: false,
    _id: false,
  })
  documents?: any;

  @Prop({
    type: {
      lat: String,
      lng: String,
      rider_moment: String,
      root_coordinates: Array,
      distancekm: String,
      eta: String,
    },
    default: {
      lat: null,
      lng: null,
      rider_moment: null,
      root_coordinates: null,
      distancekm: null,
      eta: null,
    },
    _id: false,
  })
  current_location: {
    lat: string;
    lng: string;
    rider_moment?: string;
    root_coordinates?: Array<{ latitude: number; longitude: number }> | null;
    distancekm?: string | null;
    eta?: string | null;
  };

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
  vehicle_type?: string;

  @Prop({ type: String, required: false, default: null })
  vehicle_number?: string;

  @Prop({ type: Boolean, required: false, default: false })
  is_profile_completed?: boolean;

  @Prop({
    type: {
      vehicle_type: { type: String },
      vehicle_number: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      vehicle_type: null,
      vehicle_number: null,
      status: null,
      reason: null,
    },
  })
  vehicle_info: any;

  @Prop({
    type: {
      license_number: { type: String },
      expiry_date: { type: String },
      front: { type: String },
      back: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      license_number: null,
      expiry_date: null,
      front: null,
      back: null,
      status: null,
      reason: null,
    },
  })
  vehicle_license: any;

  @Prop({
    type: {
      rc_number: { type: String },
      expiry_date: { type: String },
      front: { type: String },
      back: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      rc_number: null,
      expiry_date: null,
      front: null,
      back: null,
      status: null,
      reason: null,
    },
  })
  rc?: any;

  @Prop({
    type: {
      aadhar_number: { type: String },
      front: { type: String },
      back: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      aadhar_number: null,
      front: null,
      back: null,
      status: null,
      reason: null,
    },
  })
  aadhar: any;

  @Prop({
    type: {
      pan_number: { type: String },
      front: { type: String },
      back: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      pan_number: null,
      front: null,
      back: null,
      status: null,
      reason: null,
    },
  })
  pan: any;

  @Prop({
    type: {
      expiry_date: { type: String },
      front: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: { expiry_date: null, front: null, status: null, reason: null },
  })
  vehicle_insurance: any;
  // @Prop({
  //   type: {
  //     expiry_date: { type: String },
  //     front: { type: String },
  //     status: { type: String, enum: ['pending', 'approved', 'declined'] },
  //     reason: { type: String },
  //   },
  //   required: false,
  //   default: { expiry_date: null, front: null, status: '', reason: null },
  // })
  // pcc: any;

  @Prop({
    type: {
      bank_name: { type: String },
      account_number: { type: String },
      ifsc_code: { type: String },
      status: { type: String, enum: ['pending', 'approved', 'declined'] },
      reason: { type: String },
    },
    required: false,
    default: {
      bank_name: null,
      account_number: null,
      ifsc_code: null,
      status: null,
      reason: null,
    },
  })
  bank_detail: any;

  @Prop({ type: String, default: null })
  device_id?: string;

  @Prop({ type: Boolean, default: false })
  isDeleted?: boolean;

  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: String, default: null })
  fcm_token: string;

  @Prop({ type: Number, default: 0 })
  review_count: number;

  @Prop({ type: Number, default: 0 })
  average_rating: number;

  @Prop({ default: false })
  is_blocked: boolean;

  @Prop({ default: null })
  blocked_reason: string;

  @Prop({ default: false })
  is_suspended: boolean;

  @Prop({ type: Date, default: null })
  suspended_until: Date;

  @Prop({ default: null })
  suspended_reason: string;
}

export const RiderSchema = SchemaFactory.createForClass(Rider);
