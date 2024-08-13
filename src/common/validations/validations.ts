import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'GlobalValidation', async: false })
export class GlobalValidation implements ValidatorConstraintInterface {
  validate(text: string, args: ValidationArguments) {
    // if (args.constraints[0] == 'IsEmpty') {
    //   if (!text) {
    //     return false;
    //   }
    //   return true;
    // }
    // if (args.constraints[0] == 'IsString') {
    //   if (typeof text != 'string') {
    //     return false;
    //   }
    //   return true;
    // }
    // if (args.constraints[0] == 'IsDateString') {
    //   const regex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    //   if (!regex.test(text)) {
    //     return false;
    //   }
    // }

    if (!text) {
      return false;
    }

    switch (args.constraints[0]) {
      case 'IsEmpty':
        return typeof 

      case 'IsString':
        return typeof text == 'string';
      default:
        break;
    }
  }
}
