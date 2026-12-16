export const generateOtp = () => {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  return otp;
};

export const getOtpExpiry = (minutes) => {
  const mins = Number.isInteger(minutes) && minutes > 0 ? minutes : 10;
  return new Date(Date.now() + mins * 60 * 1000);
};