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
            projectId: riderConfig.project_id,//"test-5efd7",//riderConfig.project_id,
            clientEmail:riderConfig.client_email,//"firebase-adminsdk-b9e9l@test-5efd7.iam.gserviceaccount.com",//riderConfig.client_email,
            privateKey:riderConfig.private_key.replace(/\\n/g, '\n') //"-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC1U9sE0scHur88\nzYa3Dve06DMLtkmmH57JWFWaNXr0mMMLDOJj0PAoaEMjUWHfKsXLNRixD//QO03v\nepb4neHP0twf+5pHK7z5b+JVPaz44r0ZVQol9ASm8YIKNXlOeGCa93tZQLcOPZzI\nghcSJdijUP9EjETb+gmcKRnJx200YBuIRco/A682aR1MhYtsKJe7akwj2qKWXGR9\nD5q3PvuevjmQrDU6bJybJzL5rPxS3I6g5YG8zqW9gBWywbbvJVT71HNvb+iVRGtO\nv8arp/3RT3a3CLBE5vR23Wf/VdjydFBOb6NN533HKXEnYRwF1u4FYwEDWaPwrm4R\nu7noSGkxAgMBAAECggEABP2xx/E02CMQw8/KMc4pG4MWce+//MS0CrtkC1tbfSbv\nuFAIzzVtnfDjZ052QqFF/LDm5Pmnps7c2txJEmmuGAuLp8Yndma0kzmDRXC1Cui3\nPGzusLAT/nsHg2ZsSgXebmkWkRSuX+BODMrRqGpUtdzBb06ViNnaBhY9v86hVFFZ\n1d3ogL8nkrcsWd/VniChFsxTNmbu/x8tfBj2OMGOhm0mtg4ETgExLipF6iFL8up5\nayT2z1e3cBWZ3lo2zEJ69MmgxBtatI9tNwvrBVzecCCl94y/R6dQOqNEpaN0hu2s\nDrWZGrct2YdDMVvnHvvr6sx49XcMB7nYGgrIdn1gUQKBgQDz3aMYvzxhA4TKQjHr\n0vw0gBKn+nj+PPpqGxSUl1RZ78W2z92B8z9OWMC/v8H9cBHdZOkYErDOBJ+fRJWJ\nzjIEUYOh2boFgPDB+b2741Ge42wzncPt7UfnatEdAUKcLHMuQckvsryoZmLIGDnx\nyYqObjdHpan52i7sJN1RPHE8NQKBgQC+WZtG7BPEs3TE7cJv328SsHFbpmNqH9W6\nBj1dFIQQxjZFlv8nJCXeSNkjXXotY2bg0HxdMgtYj//lTfo/ep4OZmWqL4eqOw0R\nEXwMZf1e5fGpN+JTTrDm1NXZ/lw4usfVJ+ZK8TTwjpVEGbxcTO2OZje6CX90BMrP\ncW8vjQlAjQKBgQDnnq0YBhqs8hCfojuUBrKwkqwli4p7vyMAwHPNpeXh/hBF0CxN\nDuIj4bxA4zq3Ikh1hTC3QplXM6EAPr3hQ0zSOTHS+d7q90q0kiWZXRDa3pqYc9Hy\nG5pdvGCdMeM4Piev2Z/ig9sX/xb3gbsXYRsOqLQsgrZsrsQ+Wc0zKTtLuQKBgQCl\nAu7+C3eTpHJMqUROUSZr0DNk3Rf/jrtruS8G+tsF4552s1BbsRV23jYGV2mr4Sj1\nKSc2b0SwsJyIPxH6Z6SPHSty3iNAalKIglzELsH3u2TEaiK0T1pBsS31/XAa6aiE\nW0NjojhfdWtmjtzgMvwY3vneN4+alvDt5gsZ8KydnQKBgQDW9l4wALphoW4qdSWr\nK6wUnKJW+NaO2AqjREdueXsBJ3T6y/G2xQ+6PHhi2nLKazOw4dTazRC4UZXGywGd\nmW+HRqUd0fYAK71tiW+X58Bzxik5x0yDuNMnUcKpNIFwMsXYUiY8cgjbkDd38pfN\nOqcxZcWCXkn9oJR5KiHG6NXdBQ==\n-----END PRIVATE KEY-----\n".replace(/\\n/g, '\n'),
          }),
        },'admin_rider');
       },
      // useFactory: () => {
      //   return admin_rider.initializeApp({
      //     credential: admin_rider.credential.cert({
      //       projectId: "test-5efd7",//riderConfig.project_id,
      //       clientEmail:"firebase-adminsdk-b9e9l@test-5efd7.iam.gserviceaccount.com",//riderConfig.client_email,
      //       privateKey:"-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC1U9sE0scHur88\nzYa3Dve06DMLtkmmH57JWFWaNXr0mMMLDOJj0PAoaEMjUWHfKsXLNRixD//QO03v\nepb4neHP0twf+5pHK7z5b+JVPaz44r0ZVQol9ASm8YIKNXlOeGCa93tZQLcOPZzI\nghcSJdijUP9EjETb+gmcKRnJx200YBuIRco/A682aR1MhYtsKJe7akwj2qKWXGR9\nD5q3PvuevjmQrDU6bJybJzL5rPxS3I6g5YG8zqW9gBWywbbvJVT71HNvb+iVRGtO\nv8arp/3RT3a3CLBE5vR23Wf/VdjydFBOb6NN533HKXEnYRwF1u4FYwEDWaPwrm4R\nu7noSGkxAgMBAAECggEABP2xx/E02CMQw8/KMc4pG4MWce+//MS0CrtkC1tbfSbv\nuFAIzzVtnfDjZ052QqFF/LDm5Pmnps7c2txJEmmuGAuLp8Yndma0kzmDRXC1Cui3\nPGzusLAT/nsHg2ZsSgXebmkWkRSuX+BODMrRqGpUtdzBb06ViNnaBhY9v86hVFFZ\n1d3ogL8nkrcsWd/VniChFsxTNmbu/x8tfBj2OMGOhm0mtg4ETgExLipF6iFL8up5\nayT2z1e3cBWZ3lo2zEJ69MmgxBtatI9tNwvrBVzecCCl94y/R6dQOqNEpaN0hu2s\nDrWZGrct2YdDMVvnHvvr6sx49XcMB7nYGgrIdn1gUQKBgQDz3aMYvzxhA4TKQjHr\n0vw0gBKn+nj+PPpqGxSUl1RZ78W2z92B8z9OWMC/v8H9cBHdZOkYErDOBJ+fRJWJ\nzjIEUYOh2boFgPDB+b2741Ge42wzncPt7UfnatEdAUKcLHMuQckvsryoZmLIGDnx\nyYqObjdHpan52i7sJN1RPHE8NQKBgQC+WZtG7BPEs3TE7cJv328SsHFbpmNqH9W6\nBj1dFIQQxjZFlv8nJCXeSNkjXXotY2bg0HxdMgtYj//lTfo/ep4OZmWqL4eqOw0R\nEXwMZf1e5fGpN+JTTrDm1NXZ/lw4usfVJ+ZK8TTwjpVEGbxcTO2OZje6CX90BMrP\ncW8vjQlAjQKBgQDnnq0YBhqs8hCfojuUBrKwkqwli4p7vyMAwHPNpeXh/hBF0CxN\nDuIj4bxA4zq3Ikh1hTC3QplXM6EAPr3hQ0zSOTHS+d7q90q0kiWZXRDa3pqYc9Hy\nG5pdvGCdMeM4Piev2Z/ig9sX/xb3gbsXYRsOqLQsgrZsrsQ+Wc0zKTtLuQKBgQCl\nAu7+C3eTpHJMqUROUSZr0DNk3Rf/jrtruS8G+tsF4552s1BbsRV23jYGV2mr4Sj1\nKSc2b0SwsJyIPxH6Z6SPHSty3iNAalKIglzELsH3u2TEaiK0T1pBsS31/XAa6aiE\nW0NjojhfdWtmjtzgMvwY3vneN4+alvDt5gsZ8KydnQKBgQDW9l4wALphoW4qdSWr\nK6wUnKJW+NaO2AqjREdueXsBJ3T6y/G2xQ+6PHhi2nLKazOw4dTazRC4UZXGywGd\nmW+HRqUd0fYAK71tiW+X58Bzxik5x0yDuNMnUcKpNIFwMsXYUiY8cgjbkDd38pfN\nOqcxZcWCXkn9oJR5KiHG6NXdBQ==\n-----END PRIVATE KEY-----\n".replace(/\\n/g, '\n'),
      //     }),
      //   },'admin_rider');
      // },
    };

    const customerProvider = {
      provide: 'FIREBASE_CUSTOMER',
      useFactory: () => {
        return admin_cutomer.initializeApp({
          credential: admin_cutomer.credential.cert({
            projectId:customerConfig.project_id,//"test-5efd7", //customerConfig.project_id,
            clientEmail:customerConfig.client_email,//"firebase-adminsdk-b9e9l@test-5efd7.iam.gserviceaccount.com", //customerConfig.client_email,
            privateKey:customerConfig.private_key.replace(/\\n/g, '\n')//"-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC1U9sE0scHur88\nzYa3Dve06DMLtkmmH57JWFWaNXr0mMMLDOJj0PAoaEMjUWHfKsXLNRixD//QO03v\nepb4neHP0twf+5pHK7z5b+JVPaz44r0ZVQol9ASm8YIKNXlOeGCa93tZQLcOPZzI\nghcSJdijUP9EjETb+gmcKRnJx200YBuIRco/A682aR1MhYtsKJe7akwj2qKWXGR9\nD5q3PvuevjmQrDU6bJybJzL5rPxS3I6g5YG8zqW9gBWywbbvJVT71HNvb+iVRGtO\nv8arp/3RT3a3CLBE5vR23Wf/VdjydFBOb6NN533HKXEnYRwF1u4FYwEDWaPwrm4R\nu7noSGkxAgMBAAECggEABP2xx/E02CMQw8/KMc4pG4MWce+//MS0CrtkC1tbfSbv\nuFAIzzVtnfDjZ052QqFF/LDm5Pmnps7c2txJEmmuGAuLp8Yndma0kzmDRXC1Cui3\nPGzusLAT/nsHg2ZsSgXebmkWkRSuX+BODMrRqGpUtdzBb06ViNnaBhY9v86hVFFZ\n1d3ogL8nkrcsWd/VniChFsxTNmbu/x8tfBj2OMGOhm0mtg4ETgExLipF6iFL8up5\nayT2z1e3cBWZ3lo2zEJ69MmgxBtatI9tNwvrBVzecCCl94y/R6dQOqNEpaN0hu2s\nDrWZGrct2YdDMVvnHvvr6sx49XcMB7nYGgrIdn1gUQKBgQDz3aMYvzxhA4TKQjHr\n0vw0gBKn+nj+PPpqGxSUl1RZ78W2z92B8z9OWMC/v8H9cBHdZOkYErDOBJ+fRJWJ\nzjIEUYOh2boFgPDB+b2741Ge42wzncPt7UfnatEdAUKcLHMuQckvsryoZmLIGDnx\nyYqObjdHpan52i7sJN1RPHE8NQKBgQC+WZtG7BPEs3TE7cJv328SsHFbpmNqH9W6\nBj1dFIQQxjZFlv8nJCXeSNkjXXotY2bg0HxdMgtYj//lTfo/ep4OZmWqL4eqOw0R\nEXwMZf1e5fGpN+JTTrDm1NXZ/lw4usfVJ+ZK8TTwjpVEGbxcTO2OZje6CX90BMrP\ncW8vjQlAjQKBgQDnnq0YBhqs8hCfojuUBrKwkqwli4p7vyMAwHPNpeXh/hBF0CxN\nDuIj4bxA4zq3Ikh1hTC3QplXM6EAPr3hQ0zSOTHS+d7q90q0kiWZXRDa3pqYc9Hy\nG5pdvGCdMeM4Piev2Z/ig9sX/xb3gbsXYRsOqLQsgrZsrsQ+Wc0zKTtLuQKBgQCl\nAu7+C3eTpHJMqUROUSZr0DNk3Rf/jrtruS8G+tsF4552s1BbsRV23jYGV2mr4Sj1\nKSc2b0SwsJyIPxH6Z6SPHSty3iNAalKIglzELsH3u2TEaiK0T1pBsS31/XAa6aiE\nW0NjojhfdWtmjtzgMvwY3vneN4+alvDt5gsZ8KydnQKBgQDW9l4wALphoW4qdSWr\nK6wUnKJW+NaO2AqjREdueXsBJ3T6y/G2xQ+6PHhi2nLKazOw4dTazRC4UZXGywGd\nmW+HRqUd0fYAK71tiW+X58Bzxik5x0yDuNMnUcKpNIFwMsXYUiY8cgjbkDd38pfN\nOqcxZcWCXkn9oJR5KiHG6NXdBQ==\n-----END PRIVATE KEY-----\n".replace(/\\n/g, '\n'),
          }),
        },'admin_cutomer');
      
      // return admin_cutomer.initializeApp({
      //   credential: admin_cutomer.credential.cert({
      //     projectId:"test-5efd7", //customerConfig.project_id,
      //     clientEmail:"firebase-adminsdk-b9e9l@test-5efd7.iam.gserviceaccount.com", //customerConfig.client_email,
      //     privateKey:"-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC1U9sE0scHur88\nzYa3Dve06DMLtkmmH57JWFWaNXr0mMMLDOJj0PAoaEMjUWHfKsXLNRixD//QO03v\nepb4neHP0twf+5pHK7z5b+JVPaz44r0ZVQol9ASm8YIKNXlOeGCa93tZQLcOPZzI\nghcSJdijUP9EjETb+gmcKRnJx200YBuIRco/A682aR1MhYtsKJe7akwj2qKWXGR9\nD5q3PvuevjmQrDU6bJybJzL5rPxS3I6g5YG8zqW9gBWywbbvJVT71HNvb+iVRGtO\nv8arp/3RT3a3CLBE5vR23Wf/VdjydFBOb6NN533HKXEnYRwF1u4FYwEDWaPwrm4R\nu7noSGkxAgMBAAECggEABP2xx/E02CMQw8/KMc4pG4MWce+//MS0CrtkC1tbfSbv\nuFAIzzVtnfDjZ052QqFF/LDm5Pmnps7c2txJEmmuGAuLp8Yndma0kzmDRXC1Cui3\nPGzusLAT/nsHg2ZsSgXebmkWkRSuX+BODMrRqGpUtdzBb06ViNnaBhY9v86hVFFZ\n1d3ogL8nkrcsWd/VniChFsxTNmbu/x8tfBj2OMGOhm0mtg4ETgExLipF6iFL8up5\nayT2z1e3cBWZ3lo2zEJ69MmgxBtatI9tNwvrBVzecCCl94y/R6dQOqNEpaN0hu2s\nDrWZGrct2YdDMVvnHvvr6sx49XcMB7nYGgrIdn1gUQKBgQDz3aMYvzxhA4TKQjHr\n0vw0gBKn+nj+PPpqGxSUl1RZ78W2z92B8z9OWMC/v8H9cBHdZOkYErDOBJ+fRJWJ\nzjIEUYOh2boFgPDB+b2741Ge42wzncPt7UfnatEdAUKcLHMuQckvsryoZmLIGDnx\nyYqObjdHpan52i7sJN1RPHE8NQKBgQC+WZtG7BPEs3TE7cJv328SsHFbpmNqH9W6\nBj1dFIQQxjZFlv8nJCXeSNkjXXotY2bg0HxdMgtYj//lTfo/ep4OZmWqL4eqOw0R\nEXwMZf1e5fGpN+JTTrDm1NXZ/lw4usfVJ+ZK8TTwjpVEGbxcTO2OZje6CX90BMrP\ncW8vjQlAjQKBgQDnnq0YBhqs8hCfojuUBrKwkqwli4p7vyMAwHPNpeXh/hBF0CxN\nDuIj4bxA4zq3Ikh1hTC3QplXM6EAPr3hQ0zSOTHS+d7q90q0kiWZXRDa3pqYc9Hy\nG5pdvGCdMeM4Piev2Z/ig9sX/xb3gbsXYRsOqLQsgrZsrsQ+Wc0zKTtLuQKBgQCl\nAu7+C3eTpHJMqUROUSZr0DNk3Rf/jrtruS8G+tsF4552s1BbsRV23jYGV2mr4Sj1\nKSc2b0SwsJyIPxH6Z6SPHSty3iNAalKIglzELsH3u2TEaiK0T1pBsS31/XAa6aiE\nW0NjojhfdWtmjtzgMvwY3vneN4+alvDt5gsZ8KydnQKBgQDW9l4wALphoW4qdSWr\nK6wUnKJW+NaO2AqjREdueXsBJ3T6y/G2xQ+6PHhi2nLKazOw4dTazRC4UZXGywGd\nmW+HRqUd0fYAK71tiW+X58Bzxik5x0yDuNMnUcKpNIFwMsXYUiY8cgjbkDd38pfN\nOqcxZcWCXkn9oJR5KiHG6NXdBQ==\n-----END PRIVATE KEY-----\n".replace(/\\n/g, '\n'),
      //   }),
      // },'admin_cutomer');
    },
    };

    return {
      module: FirebaseModule,
      providers: [riderProvider, customerProvider],
      exports: [riderProvider, customerProvider],
    };
  }
}
