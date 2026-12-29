import { t } from "./lang.ts";

/** Something went wrong in a way the person should be told about. The message is shown on their screen. */
export class Trouble extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const badInput = (message = t("Something is not right. Try again.", "কিছু একটা ঠিক হয়নি। আবার চেষ্টা করুন।")) => new Trouble(400, "bad_input", message);
export const tooLate = (message: string) => new Trouble(409, "too_late", message);
