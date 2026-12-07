/**
 * Upload validation and completeness (RULES-CONTRACT.md §11).
 */
import type {
  CompletenessResult,
  DocumentId,
  Evaluation,
  FileLike,
  UploadError,
  UploadValidation,
  UploadedFile,
} from './contract';
import { MAX_FILE_NAME_LENGTH, MAX_FILES_PER_REQUIREMENT, MAX_PACKAGE_BYTES, MAX_UPLOAD_BYTES } from './constants';

// eslint-disable-next-line no-control-regex
const BAD_NAME_CHARS = /[\u0000-\u001f\u007f/\\]/;
const PDF_TYPES = ['application/pdf', 'application/x-pdf'];
const SIG = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"
const SIG_WINDOW = 1024;

export function validateUploadFile(file: FileLike | null | undefined, _requirementId: DocumentId): UploadValidation {
  if (file === null || file === undefined) {
    return { ok: false, errors: [{ code: 'no-file', message: 'No file was chosen for this document.' }] };
  }
  const errors: UploadError[] = [];
  const name = String(file.name ?? '');
  const label = `"${name}"`;
  if (name.trim().length === 0 || name.length > MAX_FILE_NAME_LENGTH || BAD_NAME_CHARS.test(name)) {
    errors.push({
      code: 'bad-name',
      message: `The file name ${label} is not allowed: use up to ${MAX_FILE_NAME_LENGTH} characters, without slashes or control characters.`,
    });
  }
  const dot = name.lastIndexOf('.');
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
  const type = String(file.type ?? '').toLowerCase();
  if (ext !== 'pdf' || (type !== '' && !PDF_TYPES.includes(type))) {
    errors.push({ code: 'not-pdf', message: `The file ${label} is not a PDF. Only PDF files can be uploaded.` });
  }
  if (file.size === 0) errors.push({ code: 'empty', message: `The file ${label} is empty.` });
  if (file.size > MAX_UPLOAD_BYTES) {
    errors.push({ code: 'too-large', message: `The file ${label} is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` });
  }
  return { ok: errors.length === 0, errors };
}

export function pdfSignature(head: Uint8Array): boolean {
  const last = Math.min(head.length - SIG.length, SIG_WINDOW - SIG.length);
  for (let i = 0; i <= last; i++) {
    let match = true;
    for (let j = 0; j < SIG.length; j++) {
      if (head[i + j] !== SIG[j]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

/** validateUpload + signature check; a failed signature adds one `not-pdf` (never two; CONTRACT-ISSUES #7). */
export function uploadErrors(u: UploadedFile): UploadError[] {
  const errors = [...validateUploadFile(u, u.requirementId).errors];
  if (!pdfSignature(u.bytes) && !errors.some((e) => e.code === 'not-pdf')) {
    errors.push({ code: 'not-pdf', message: `The file "${u.name}" does not contain PDF data.` });
  }
  return errors;
}

export function completeness(ev: Evaluation, uploads: UploadedFile[]): CompletenessResult {
  const emitted = new Set<string>(ev.documents.map((d) => d.id));
  const invalid: CompletenessResult['invalid'] = [];
  const unexpected: UploadedFile[] = [];
  const validFor = new Set<string>();
  const counts = new Map<DocumentId, number>();
  let total = 0;
  for (const u of uploads) {
    total += u.size;
    counts.set(u.requirementId, (counts.get(u.requirementId) ?? 0) + 1);
    const errors = uploadErrors(u);
    if (errors.length > 0) invalid.push({ file: u, errors });
    if (!emitted.has(u.requirementId)) unexpected.push(u);
    else if (errors.length === 0) validFor.add(u.requirementId);
  }
  // Applicant walkthrough 2, P2-1: a document only "Staff to confirm" never blocks the package; it is listed
  // as pending staff confirmation instead (RULES-CONTRACT.md §11, §16 item 34).
  const notUploaded = ev.documents.filter((d) => d.when === 'application' && !validFor.has(d.id));
  const missing = notUploaded.filter((d) => !d.staffToConfirm);
  const pendingStaffConfirmation = notUploaded.filter((d) => d.staffToConfirm);
  const tooManyFiles = [...counts.entries()].filter(([, n]) => n > MAX_FILES_PER_REQUIREMENT).map(([id]) => id);
  const tooLarge = total > MAX_PACKAGE_BYTES;
  return {
    ok: missing.length === 0 && invalid.length === 0 && unexpected.length === 0 && tooManyFiles.length === 0 && !tooLarge,
    missing,
    pendingStaffConfirmation,
    unexpected,
    invalid,
    tooLarge,
    tooManyFiles,
  };
}
