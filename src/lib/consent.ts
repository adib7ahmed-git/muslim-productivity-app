/** The privacy policy that people agree to. Its date is shown on the page. */
export const POLICY = "2026-12-24";
/**
 * Someone who agreed to an earlier policy than this is asked again. Move it up to POLICY only when
 * a change affects what is collected, why, or who sees it.
 */
const ASK_BEFORE = "2026-12-24";
export const MIN_AGE = 16;
export const CONTACT = "niyyahactive@gmail.com";

/** Kept with the account itself, so it is deleted with it. */
export const agreement = () => ({ privacy_policy: POLICY, privacy_agreed_at: new Date().toISOString() });
export const hasAgreed = (about: Record<string, unknown> | undefined) => typeof about?.privacy_policy === "string" && about.privacy_policy >= ASK_BEFORE;
