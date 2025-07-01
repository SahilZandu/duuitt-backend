import { Module, DynamicModule } from '@nestjs/common';
import * as admin_rider from 'firebase-admin';
import * as admin_customer from 'firebase-admin';
import * as admin_vendor from 'firebase-admin';

@Module({})
export class FirebaseModule {
  static forRoot(
    riderConfig: {
      project_id: string;
      client_email: string;
      private_key: string;
    },
    customerConfig: {
      project_id: string;
      client_email: string;
      private_key: string;
    },
    vendorConfig: {
      project_id: string;
      client_email: string;
      private_key: string;
    },
  ): DynamicModule {
    const formatPrivateKey = (key: string) =>
      key.includes('\\n') ? key.replace(/\\n/g, '\n') : key;

    const riderProvider = {
      provide: 'FIREBASE_RIDER',
      useFactory: () => {
        return admin_rider.initializeApp(
          {
            credential: admin_rider.credential.cert({
              projectId: riderConfig.project_id,
              clientEmail: riderConfig.client_email,
              privateKey: formatPrivateKey(riderConfig.private_key),
            }),
          },
          'admin_rider',
        );
      },
    };

    const customerProvider = {
      provide: 'FIREBASE_CUSTOMER',
      useFactory: () => {
        return admin_customer.initializeApp(
          {
            credential: admin_customer.credential.cert({
              projectId: customerConfig.project_id,
              clientEmail: customerConfig.client_email,
              privateKey: formatPrivateKey(customerConfig.private_key),
            }),
          },
          'admin_customer',
        );
      },
    };

    const vendorProvider = {
      provide: 'FIREBASE_VENDOR',
      useFactory: () => {
        return admin_vendor.initializeApp(
          {
            credential: admin_vendor.credential.cert({
              projectId: vendorConfig.project_id,
              clientEmail: vendorConfig.client_email,
              privateKey: formatPrivateKey(vendorConfig.private_key),
            }),
          },
          'admin_vendor',
        );
      },
    };

    return {
      module: FirebaseModule,
      providers: [riderProvider, customerProvider, vendorProvider],
      exports: [riderProvider, customerProvider, vendorProvider],
    };
  }
}
