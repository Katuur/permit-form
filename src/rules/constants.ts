// Runtime constants shared by the contract (re-exported from contract.ts) and
// the rule modules. Kept here so the rule modules do not import contract.ts at
// runtime (contract.ts imports them).

/** Exact fee-estimate label (matrix §Fees). */
export const FEE_ESTIMATE_LABEL =
  'Estimate only, based on Fees and Charges Bylaw 5383 (2026 schedule); final fees set by District staff.';
export const FEE_SCHEDULE = 'Fees and Charges Bylaw 5383 (2026 schedule)';
export const DISCLAIMER =
  'Test build – not an official District of West Vancouver service. Nothing has been submitted.';

/** Maximum size of one uploaded file: 25 MiB. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
/** Maximum total size of all uploads in one package: 250 MiB. */
export const MAX_PACKAGE_BYTES = 250 * 1024 * 1024;
/** Maximum file-name length in characters. */
export const MAX_FILE_NAME_LENGTH = 150;
/** Maximum files per document requirement. */
export const MAX_FILES_PER_REQUIREMENT = 10;

/** Default app version recorded in package manifests (package.json version). */
export const APP_VERSION = '0.1.0';
