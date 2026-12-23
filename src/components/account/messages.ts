import type { AuthError } from "@supabase/supabase-js";

export const MIN_PASSWORD = 8;

/** Supabase stores at most 72 bytes of a password. Letters outside English take two or more. */
export const tooLong = (password: string) => new TextEncoder().encode(password).length > 72;
export const TOO_LONG = "That password is too long. Use 72 characters or fewer.";

/** Says what to do next, in plain words, without revealing which emails have accounts. */
export function explain(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials": return "That email and password do not match. Check them and try again.";
    case "email_not_confirmed": return "Confirm your email first. Open the link we sent you, then sign in.";
    case "weak_password": return "Choose a stronger password: longer, and not one that is easy to guess.";
    case "same_password": return "That is your current password. Choose a different one.";
    case "email_address_invalid": return "That email address does not look right. Check it and try again.";
    case "over_email_send_rate_limit": return "Too many emails have been sent for now. Wait an hour, then try again.";
    case "over_request_rate_limit": return "Too many tries. Wait a few minutes, then try again.";
    case "email_address_not_authorized": return "NIYYAH cannot send email to this address yet.";
    case "signup_disabled": return "New accounts are closed at the moment.";
    default: return error.status ? "Something went wrong. Please try again." : "We could not connect. Check your internet and try again.";
  }
}
