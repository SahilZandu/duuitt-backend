// Utility function to generate a numeric OTP of a specific length
export const generateNumericOtp = (length: number): number => {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return Math.floor(Math.random() * (max - min + 1)) + min;
};
