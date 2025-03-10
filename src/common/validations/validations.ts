import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
@ValidatorConstraint({ name: 'GlobalValidation', async: false })
export class GlobalValidation implements ValidatorConstraintInterface {
  validate(text: string, args: ValidationArguments) {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    const timeString = /^\d{2}:\d{2}$/;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const gstnRegex =
      /^[0-9]{2}[A-Z]{3}[ABCFGHLJPTF]{1}[A-Z]{1}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    const accountRegex = /^[0-9]{9,18}$/;
    const panRegex = /^([a-zA-Z]){5}([0-9]){4}([a-zA-Z]){1}?$/;
    switch (args.constraints[0]) {
      case 'IsEmpty':
        return !text ? false : true;
      case 'IsString':
        return typeof text !== 'string' ? false : true;
      case 'IsNumber':
        return typeof text !== 'number' ? false : true;
      case 'IsDateString':
        return !regex.test(text) ? false : true;
      case 'IsTimeString':
        return !timeString.test(text) ? false : true;
      case 'IsEmail':
        return !emailRegex.test(text) ? false : true;
      case 'EmailorPhone':
        const object = args.object as any;
        const { email, phone } = object;
        return email || phone;
      case 'IsGSTN':
        return !gstnRegex.test(text) ? false : true;
      case 'IsIFSC':
        return !ifscRegex.test(text) ? false : true;
      case 'IsAccount':
        return !accountRegex.test(text) ? false : true;
      case 'IsPAN':
        return !panRegex.test(text) ? false : true;
      default:
        return true;
    }
  }
  //   defaultMessage(args: ValidationArguments) {
  //     switch (args.constraints[0]) {
  //         case 'ISGSTN':
  //             return `${args.property} must be a valid GSTN number`; // Custom message for GSTN
  //         // You can add more cases for different validation types here
  //         case 'ISANOTHERVALIDATION':
  //             return `${args.property} failed another validation`; // Custom message for another validation
  //         default:
  //             return `${args.property} is invalid`; // Default error message
  //     }
  // }
}
