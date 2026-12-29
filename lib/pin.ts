/** 1111, 1234 and 4321 are the first ones anybody would try. */
export const tooEasy = (pin: string) => /^(\d)\1+$/.test(pin) || "01234567890".includes(pin) || "09876543210".includes(pin);
