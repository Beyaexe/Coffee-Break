export const rewardRequestLimit = 1500

export function validRewardEmail(email: string) {
  return email.length <= 254 && /^[\x21-\x7e]+$/.test(email) &&
    /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
}
