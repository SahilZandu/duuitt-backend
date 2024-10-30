import { Module, DynamicModule } from '@nestjs/common';
import * as admin_cutomer from 'firebase-admin';
import * as admin_rider from 'firebase-admin';

@Module({})
export class FirebaseModule {
  static forRoot(
    riderConfig: { project_id: string; client_email: string; private_key: string },
    customerConfig: { project_id: string; client_email: string; private_key: string },
  ): DynamicModule {
    const riderProvider = {
      provide: 'FIREBASE_RIDER',
      useFactory: () => {
        return admin_rider.initializeApp({
          credential: admin_rider.credential.cert({
            projectId: riderConfig.project_id,
            clientEmail: riderConfig.client_email,
            privateKey: riderConfig.private_key.replace(/\\n/g, '\n'),
          }),
        },'admin_rider');
      },
    };

    const customerProvider = {
      provide: 'FIREBASE_CUSTOMER',
      useFactory: () => {
        return admin_cutomer.initializeApp({
          credential: admin_cutomer.credential.cert({
            projectId: customerConfig.project_id,
            clientEmail: customerConfig.client_email,
            privateKey: customerConfig.private_key.replace(/\\n/g, '\n'),
          }),
        },'admin_cutomer');
      },
    };

    return {
      module: FirebaseModule,
      providers: [riderProvider, customerProvider],
      exports: [riderProvider, customerProvider],
    };
  }
}
