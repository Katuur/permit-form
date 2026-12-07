/**
 * The applicant form controller: holds state, renders the step views with a
 * DOM morph and handles events. Nothing here sends data anywhere: drafts go
 * to localStorage (without files) and the package is built in the browser and
 * downloaded.
 */
import {
  type AddressIndex,
  type AddressMatch,
  type ParcelCandidate,
  type ParcelTable,
  dataUrl,
  describeCandidates,
  loadAddressIndex,
  loadParcels,
  parseAddressQuery,
  searchAddresses,
  toRulesParcel,
} from '../data/parcels';
import type { Answers, DocumentId, MechanicalQuantities, QuestionField, UploadedFile } from '../rules/contract';
import { MAX_FILES_PER_REQUIREMENT, MAX_PACKAGE_BYTES, buildPackage, hasPdfSignature, validateUpload } from '../rules/contract';
import { STEPS, specFor } from './fields';
import { morphInto } from './morph';
import { suggestions } from './prefill';
import { type Compiled, type Draft, type OwnerDraft, blankDraft, compile, loadDraft, saveDraft, setPermit } from './state';
import { type Problem, firstInvalidStep, validateStep } from './validate';
import { asideView, formView, railView, requirementCounts, type RequirementCounts, type ViewModel } from './views';

interface Els {
  main: HTMLElement;
  rail: HTMLElement;
  aside: HTMLElement;
  live: HTMLElement;
}

const SEARCH_LIMIT = 12;
/** Quiet time before "requirements updated" is announced (arrowing through a radio group changes the answer on every key). */
const ANNOUNCE_DELAY_MS = 1500;

export class App {
  private draft: Draft;
  private compiled!: Compiled;
  private uploads: UploadedFile[] = [];
  private uploadErrors: Record<string, string[]> = {};
  private index: AddressIndex | null = null;
  private indexFailed = false;
  private tablePromise: Promise<ParcelTable> | null = null;
  private metaDataAsOf: string | null = null;
  private search = { matches: [] as AddressMatch[], active: -1, open: false, status: '' };
  private candidates: ParcelCandidate[] | null = null;
  private packageStatus: ViewModel['packageStatus'] = null;
  /** Error summary frozen at the last Continue / Download, for one step. */
  private summary: { step: number; problems: Problem[] } | null = null;
  /** aria-controls id of the open "Staff to confirm" toggletip. */
  private openTip: string | null = null;
  private announcedCounts: RequirementCounts | null = null;
  private announceTimer: number | undefined;
  /** Latest address/parcel pick; slower earlier loads must not overwrite it. */
  private pickToken = 0;

  constructor(
    private els: Els,
    private storage: Storage | null,
  ) {
    this.draft = loadDraft(storage);
  }

  start(): void {
    const { main, rail, aside } = this.els;
    for (const root of [main, rail, aside]) {
      root.addEventListener('input', (e) => this.onInput(e));
      root.addEventListener('change', (e) => this.onChange(e));
      root.addEventListener('click', (e) => this.onClick(e));
      root.addEventListener('keydown', (e) => this.onKeydown(e as KeyboardEvent));
    }
    main.addEventListener('submit', (e) => {
      e.preventDefault();
      this.continue();
    });
    main.addEventListener('focusout', (e) => {
      // A toggletip closes when focus leaves it (but not when focus moves within it).
      const tt = (e.target as Element).closest?.('.tt');
      const next = (e as FocusEvent).relatedTarget as Node | null;
      if (tt && this.openTip && (!next || !tt.contains(next))) this.closeTip(false);
      if ((e.target as Element).id === 'address-search') {
        // Close the list when focus leaves the box (but not before a click on an option lands).
        setTimeout(() => {
          if (document.activeElement?.id !== 'address-search' && this.search.open) {
            this.search.open = false;
            this.render();
          }
        }, 150);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.openTip) {
        e.preventDefault();
        this.closeTip(true);
      }
    });
    document.addEventListener('click', (e) => {
      if (!this.openTip) return;
      const tt = (e.target as Element).closest?.('.tt');
      if (!tt || !tt.querySelector(`[aria-controls="${this.openTip}"]`)) this.closeTip(false);
    });
    try {
      this.render();
    } catch {
      // A stored draft the form cannot show (C2): start again rather than leave a blank page.
      this.draft = blankDraft();
      this.render();
      this.search.status = 'Your saved draft could not be read, so the form has started again.';
      this.render();
    }
    this.setTitle();
    void this.loadData();
  }

  private closeTip(refocus: boolean): void {
    const id = this.openTip;
    this.openTip = null;
    this.applyTipState();
    if (refocus && id) document.querySelector<HTMLElement>(`[aria-controls="${id}"]`)?.focus();
  }

  /** Toggletip state lives here, so it survives re-renders. */
  private applyTipState(): void {
    for (const b of document.querySelectorAll<HTMLElement>('[data-action="tip"]')) {
      const id = b.getAttribute('aria-controls') ?? '';
      const open = id === this.openTip;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      const tip = document.getElementById(id);
      if (tip) tip.hidden = !open;
    }
  }

  // ---------------------------------------------------------------- data

  private async loadData(): Promise<void> {
    this.search.status = 'Loading the address list…';
    this.render();
    try {
      this.index = await loadAddressIndex();
      this.search.status = '';
      if (this.draft.address.query && !this.draft.parcel && !this.draft.address.label) this.runSearch(false);
      if (this.isStale(this.index.dataAsOf)) {
        this.render();
        await this.refreshParcel(this.index);
        return;
      }
    } catch {
      this.indexFailed = true;
      this.search.status = 'The address list could not be loaded. Choose “I can’t find the address” to enter it yourself.';
    }
    this.render();
    void fetch(dataUrl('parcels-meta.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((m: { dataAsOf?: string } | null) => {
        if (m?.dataAsOf) {
          this.metaDataAsOf = m.dataAsOf;
          this.render();
        }
      })
      .catch(() => undefined);
    if (this.draft.address.rows.length > 1) void this.ensureCandidates().catch(() => undefined);
  }

  /** The draft's parcel or address rows come from an older data snapshot (C3). */
  private isStale(dataAsOf: string): boolean {
    const a = this.draft.address;
    if (a.manual || !a.label) return false;
    const saved = this.draft.parcel?.data_as_of ?? a.dataAsOf;
    return saved !== null && saved !== dataAsOf;
  }

  /**
   * The property data was refreshed since the draft was saved: look the saved
   * address up again in the new data, so zone, DPA and year built are current
   * and the stored row numbers (which may now point at other parcels) are
   * replaced. If the address is gone, ask for it again.
   */
  private async refreshParcel(index: AddressIndex): Promise<void> {
    const a = this.draft.address;
    const label = a.label ?? '';
    const oldPid = this.draft.parcel?.pid ?? null;
    const m = searchAddresses(index, label, SEARCH_LIMIT).find((x) => x.label === label);
    this.draft.parcel = null;
    this.candidates = null;
    if (!m) {
      a.label = null;
      a.rows = [];
      a.dataAsOf = null;
      this.search.status = `The District property data was updated (as of ${index.dataAsOf}) and ${label} is no longer in it. Search for the address again.`;
      this.render();
      return;
    }
    a.rows = [...m.rows];
    a.dataAsOf = index.dataAsOf;
    try {
      const t = await this.loadTable();
      if (m.rows.length === 1) this.draft.parcel = toRulesParcel(t.get(m.rows[0] as number), t.dataAsOf);
      else {
        this.candidates = describeCandidates(t, m.rows);
        const same = this.candidates.find((c) => oldPid !== null && c.pid === oldPid);
        if (same) this.draft.parcel = toRulesParcel(t.get(same.row), t.dataAsOf);
      }
      this.search.status = `The property details were refreshed from the latest District data (as of ${t.dataAsOf}).`;
    } catch {
      this.search.status = 'Property details could not be loaded. Try again, or enter the address yourself.';
    }
    this.render();
  }

  private loadTable(): Promise<ParcelTable> {
    if (!this.tablePromise) {
      this.tablePromise = loadParcels();
      this.tablePromise.catch(() => (this.tablePromise = null));
    }
    return this.tablePromise;
  }

  private async ensureCandidates(): Promise<void> {
    const token = this.pickToken;
    const t = await this.loadTable();
    if (token !== this.pickToken) return;
    this.candidates = describeCandidates(t, this.draft.address.rows);
    this.render();
  }

  // ---------------------------------------------------------------- rendering

  private ctx() {
    return { draft: this.draft, compiled: this.compiled, uploads: this.uploads };
  }

  private stepOk = (i: number): boolean => {
    const s = STEPS[i];
    return s ? validateStep(s.id, this.ctx()).length === 0 : false;
  };

  private problems(): Problem[] {
    const i = this.draft.step;
    const s = STEPS[i];
    return s && this.draft.attempted.includes(i) ? validateStep(s.id, this.ctx()) : [];
  }

  private freezeSummary(): void {
    const s = STEPS[this.draft.step];
    this.summary = s ? { step: this.draft.step, problems: validateStep(s.id, this.ctx()) } : null;
  }

  render(): void {
    this.compiled = compile(this.draft);
    const vm: ViewModel = {
      draft: this.draft,
      compiled: this.compiled,
      uploads: this.uploads,
      uploadErrors: this.uploadErrors,
      problems: this.problems(),
      summary: this.summary?.step === this.draft.step ? this.summary.problems : [],
      search: { ...this.search, loading: !this.index, indexFailed: this.indexFailed },
      candidates: this.candidates,
      dataAsOf: this.metaDataAsOf,
      packageStatus: this.packageStatus,
    };
    morphInto(this.els.main, formView(vm).value);
    morphInto(this.els.rail, railView(vm, this.stepOk).value);
    morphInto(this.els.aside, asideView(vm).value);
    document.body.classList.toggle('showsrc', this.draft.showSources);
    this.applyTipState();
    this.setTitle(vm.summary.length > 0);
    saveDraft(this.storage, this.draft);
    this.scheduleRequirementsAnnouncement();
  }

  /**
   * Announce what changed in the requirements once answers settle (A3): one
   * debounced message with the differences ("2 more documents needed, 1 new
   * warning"), not the totals on every key press.
   */
  private scheduleRequirementsAnnouncement(): void {
    const now = requirementCounts(this.compiled.evaluation);
    if (!this.announcedCounts) {
      this.announcedCounts = now;
      return;
    }
    window.clearTimeout(this.announceTimer);
    this.announceTimer = window.setTimeout(() => {
      const cur = requirementCounts(this.compiled.evaluation);
      const before = this.announcedCounts ?? cur;
      this.announcedCounts = cur;
      const parts: string[] = [];
      const diff = (n: number, one: string, many: string, more: string, fewer: string) => {
        if (n > 0) parts.push(`${n} ${more} ${n === 1 ? one : many}`);
        if (n < 0) parts.push(`${-n} ${fewer} ${n === -1 ? one : many}`);
      };
      diff(cur.documents - before.documents, 'document needed', 'documents needed', 'more', 'fewer');
      diff(cur.approvals - before.approvals, 'approval needed first', 'approvals needed first', 'more', 'fewer');
      const w = cur.warnings - before.warnings;
      if (w > 0) parts.push(`${w} new ${w === 1 ? 'warning' : 'warnings'}`);
      if (parts.length) this.announce(`Requirements updated: ${parts.join(', ')}.`);
    }, ANNOUNCE_DELAY_MS);
  }

  private announce(text: string): void {
    const live = this.els.live;
    live.textContent = '';
    window.setTimeout(() => (live.textContent = text), 50);
  }

  private setTitle(errors = false): void {
    const s = STEPS[this.draft.step];
    document.title = `${errors ? 'Error: ' : ''}Step ${this.draft.step + 1} of ${STEPS.length}: ${s?.label ?? ''} – Building and trade permit application (test build)`;
  }

  private go(i: number, focus: 'heading' | 'errors' = 'heading'): void {
    this.draft.step = Math.max(0, Math.min(STEPS.length - 1, i));
    this.packageStatus = null;
    this.openTip = null;
    if (focus === 'errors') this.freezeSummary();
    else this.summary = null;
    this.render();
    window.scrollTo({ top: 0 });
    const el = focus === 'errors' ? document.getElementById('errsum') : document.getElementById('step-title');
    (el ?? document.getElementById('step-title'))?.focus({ preventScroll: true });
  }

  private continue(): void {
    const i = this.draft.step;
    if (!this.draft.attempted.includes(i)) this.draft.attempted.push(i);
    if (!this.stepOk(i)) {
      this.freezeSummary();
      this.render();
      const sum = document.getElementById('errsum');
      sum?.scrollIntoView({ block: 'start' });
      sum?.focus({ preventScroll: true });
      return;
    }
    this.go(i + 1);
  }

  // ---------------------------------------------------------------- state updates

  private setPath(path: string, value: unknown): void {
    if (path === 'values.permit') {
      setPermit(this.draft, value === '' ? undefined : (value as Answers['permit']));
      return;
    }
    const parts = path.split('.');
    let obj = this.draft as unknown as Record<string, unknown>;
    for (const p of parts.slice(0, -1)) {
      if (obj[p] === undefined || obj[p] === null) obj[p] = {};
      obj = obj[p] as Record<string, unknown>;
    }
    const last = parts[parts.length - 1] as string;
    if (value === '' || value === undefined) delete obj[last];
    else obj[last] = value;
  }

  private setField(field: QuestionField, value: unknown): void {
    const values = this.draft.values as Record<string, unknown>;
    if (value === undefined) delete values[field];
    else values[field] = value;
  }

  private parseNumber(raw: string, integer: boolean): number | null {
    const t = raw.replace(/[,$\s]/g, '');
    if (!t) return null;
    if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
    const n = Number(t);
    if (integer && !Number.isInteger(n)) return NaN;
    return n;
  }

  private onInput(e: Event): void {
    const t = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (t.dataset.action === 'address-input') {
      this.draft.address.query = t.value;
      if (this.draft.address.label !== null || this.draft.parcel) {
        this.draft.address.label = null;
        this.draft.address.rows = [];
        this.draft.address.unitNote = null;
        this.draft.parcel = null;
        this.candidates = null;
      }
      this.runSearch(true);
      this.render();
      return;
    }
    if (t instanceof HTMLInputElement && (t.type === 'radio' || t.type === 'checkbox' || t.type === 'file')) return;
    if (t.dataset.path) {
      this.setPath(t.dataset.path, t.value);
      // M11: remember which generated summary the edited description was written against.
      if (t.dataset.path === 'values.description') {
        const basis = this.compiled?.generatedSummary;
        if (basis) this.draft.values.description_basis = basis;
        else delete this.draft.values.description_basis;
      }
      this.render();
    } else if (t.dataset.field) {
      this.updateField(t);
      this.render();
    } else if (t.dataset.mech) {
      this.updateMech(t as HTMLInputElement);
      this.render();
    }
  }

  private updateField(t: HTMLInputElement | HTMLTextAreaElement): void {
    const field = t.dataset.field as QuestionField;
    const kind = t.dataset.kind;
    if (kind === 'number') {
      const spec = specFor(field);
      const n = this.parseNumber(t.value, !!spec.integer);
      if (n === null) {
        delete this.draft.badNumbers[field];
        this.setField(field, undefined);
      } else if (Number.isNaN(n)) {
        this.draft.badNumbers[field] = t.value;
        this.setField(field, undefined);
      } else {
        delete this.draft.badNumbers[field];
        this.setField(field, n);
      }
    } else if (kind === 'text') {
      this.setField(field, t.value === '' ? undefined : t.value);
    } else if (kind === 'yn' || kind === 'choice') {
      this.setField(field, field === 'code_part' && t.value !== 'unknown' ? Number(t.value) : t.value);
    } else if (kind === 'multi') {
      const cur = new Set((this.draft.values[field] as string[] | undefined) ?? []);
      if ((t as HTMLInputElement).checked) cur.add(t.value);
      else cur.delete(t.value);
      this.setField(field, [...cur]);
    } else if (kind === 'check') {
      this.setField(field, (t as HTMLInputElement).checked ? true : undefined);
    }
  }

  private updateMech(t: HTMLInputElement): void {
    const key = t.dataset.mech as keyof MechanicalQuantities;
    const m = { ...(this.draft.values.mech ?? {}) } as Record<string, unknown>;
    if (t.dataset.kind === 'check') {
      if (t.checked) m[key] = true;
      else delete m[key];
    } else if (t.dataset.kind === 'list') {
      // Semicolons or spaces separate entries; a comma is read as a thousands separator ("1,500").
      const tokens = t.value.split(/[;\s]+/).filter(Boolean);
      const list = tokens.map((x) => this.parseNumber(x, false));
      const bad = list.some((n) => n === null || Number.isNaN(n));
      if (bad) this.draft.badNumbers[`mech.${key}`] = t.value;
      else delete this.draft.badNumbers[`mech.${key}`];
      if (!bad && list.length) m[key] = list as number[];
      else delete m[key];
    } else {
      const n = this.parseNumber(t.value, false);
      if (n !== null && Number.isNaN(n)) this.draft.badNumbers[`mech.${key}`] = t.value;
      else delete this.draft.badNumbers[`mech.${key}`];
      if (n === null || Number.isNaN(n)) delete m[key];
      else m[key] = n;
    }
    this.draft.values.mech = m as MechanicalQuantities;
    if (!Object.keys(m).length) delete this.draft.values.mech;
  }

  private onChange(e: Event): void {
    const t = e.target as HTMLInputElement;
    if (t.dataset.action === 'upload') {
      const files = t.files ? Array.from(t.files) : [];
      t.value = '';
      void this.addFiles(t.dataset.doc as DocumentId, files);
      return;
    }
    if (t.dataset.action === 'pick-parcel') {
      void this.pickParcel(Number(t.value));
      return;
    }
    if (t.dataset.action === 'toggle-sources') {
      this.draft.showSources = t.checked;
      this.render();
      return;
    }
    if (t.type !== 'radio' && t.type !== 'checkbox') return;
    if (t.dataset.path) {
      this.setPath(t.dataset.path, t.type === 'checkbox' ? t.checked : t.dataset.bool ? t.value === 'true' : t.value);
    } else if (t.dataset.field) {
      this.updateField(t);
    } else if (t.dataset.mech) {
      this.updateMech(t);
    } else return;
    // m8: who is applying changes which contacts and checks the step has, so the error summary is
    // refreshed then. Other answers keep the frozen summary until the next Continue (A2, N4).
    if (this.summary?.step === this.draft.step && t.dataset.path === 'values.applicant_role') {
      this.compiled = compile(this.draft);
      this.freezeSummary();
    }
    this.render();
  }

  // ---------------------------------------------------------------- address search

  private runSearch(open: boolean): void {
    const q = this.draft.address.query.trim();
    if (!this.index) {
      this.search = { matches: [], active: -1, open: false, status: this.indexFailed ? this.search.status : 'Loading the address list…' };
      return;
    }
    if (q.length < 3) {
      this.search = { matches: [], active: -1, open: false, status: q ? 'Keep typing: enter at least the street number and part of the street name.' : '' };
      return;
    }
    const matches = searchAddresses(this.index, q, SEARCH_LIMIT);
    this.search = {
      matches,
      active: -1,
      open: open && matches.length > 0,
      status: matches.length
        ? `${matches.length === SEARCH_LIMIT ? `${SEARCH_LIMIT} or more` : matches.length} matching ${matches.length === 1 ? 'address' : 'addresses'}.`
        : 'No matching address in the District list. Check the spelling, or choose “I can’t find the address” below.',
    };
  }

  private unitsAt(m: AddressMatch): number {
    if (!this.index || m.unit !== null) return 0;
    return this.index.entries.filter((e) => e.house === m.house && e.street === m.street && e.unit !== null).length;
  }

  private async pickMatch(m: AddressMatch): Promise<void> {
    const typedUnit = parseAddressQuery(this.draft.address.query).unit;
    const a = this.draft.address;
    a.label = m.label;
    a.query = m.label;
    a.rows = [...m.rows];
    a.dataAsOf = this.index?.dataAsOf ?? null;
    a.manual = false;
    this.draft.parcel = null;
    this.candidates = null;
    const token = ++this.pickToken;
    const units = this.unitsAt(m);
    a.unitNote =
      m.unitMatch === 'not-found'
        ? `We could not find unit ${typedUnit ?? ''} at ${m.label} in the District list, so we used the building address. Strata units are sometimes listed as their own address; search again if the work is inside one unit.`
        : units > 0
          ? `${m.label} has ${units} strata units listed separately. If the work is inside one unit, search for it, for example “101-${m.house} ${m.street}”.`
          : null;
    this.search = { matches: [], active: -1, open: false, status: 'Loading property details…' };
    const box = document.getElementById('address-search');
    if (box instanceof HTMLInputElement) box.value = m.label;
    this.render();
    try {
      const t = await this.loadTable();
      if (token !== this.pickToken) return;
      // One live region only (#address-status, A3): no second announcement in #live.
      if (m.rows.length === 1) {
        this.draft.parcel = toRulesParcel(t.get(m.rows[0] as number), t.dataAsOf);
        this.search.status = `Selected ${m.label}. Zone ${this.draft.parcel.zone ?? 'not recorded'}. Property details are shown below.`;
      } else {
        this.candidates = describeCandidates(t, m.rows);
        this.search.status = `${m.rows.length} parcels share the address ${m.label}. Choose which one the work is on, below.`;
      }
    } catch {
      if (token !== this.pickToken) return;
      this.search.status = 'Property details could not be loaded. Try again, or enter the address yourself.';
    }
    this.render();
  }

  private async pickParcel(row: number): Promise<void> {
    const token = ++this.pickToken;
    try {
      const t = await this.loadTable();
      if (token !== this.pickToken) return;
      this.draft.parcel = toRulesParcel(t.get(row), t.dataAsOf);
    } catch {
      if (token !== this.pickToken) return;
      this.search.status = 'Property details could not be loaded. Try again, or enter the address yourself.';
    }
    this.render();
  }

  // ---------------------------------------------------------------- uploads

  private async addFiles(docId: DocumentId, files: File[]): Promise<void> {
    const errors: string[] = [];
    let added = 0;
    const tooMany = (f: File) => {
      const others = this.uploads.filter((u) => u.requirementId === docId && u.name !== f.name).length;
      return others >= MAX_FILES_PER_REQUIREMENT;
    };
    const tooBig = (f: File) => {
      const total = this.uploads.filter((u) => !(u.requirementId === docId && u.name === f.name)).reduce((n, u) => n + u.size, 0);
      return total + f.size > MAX_PACKAGE_BYTES;
    };
    const limitMsg = (f: File) =>
      tooMany(f)
        ? `${f.name} was not added: one document can have at most ${MAX_FILES_PER_REQUIREMENT} files.`
        : `${f.name} was not added: all files together would be larger than ${MAX_PACKAGE_BYTES / 1024 / 1024} MB. Remove or compress some files.`;
    for (const f of files) {
      // Checked before reading the file (no need to hold it in memory) ...
      if (tooMany(f) || tooBig(f)) {
        errors.push(limitMsg(f));
        continue;
      }
      const v = validateUpload(f, docId);
      if (!v.ok) {
        errors.push(...v.errors.map((x) => x.message));
        continue;
      }
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (!hasPdfSignature(bytes.subarray(0, 1024))) {
        errors.push(`${f.name} is not a PDF: its contents do not start like a PDF file. Save or export it as PDF and try again.`);
        continue;
      }
      // ... and again after the await: another selection may have added files meanwhile (N5).
      if (tooMany(f) || tooBig(f)) {
        errors.push(limitMsg(f));
        continue;
      }
      this.uploads = this.uploads.filter((u) => !(u.requirementId === docId && u.name === f.name));
      this.uploads.push({ name: f.name, type: f.type, size: f.size, requirementId: docId, bytes });
      added++;
    }
    if (errors.length) this.uploadErrors[docId] = errors;
    else delete this.uploadErrors[docId];
    this.render();
    const name = this.compiled.evaluation.documents.find((d) => d.id === docId)?.name ?? 'the document';
    this.announce([added ? `${added} ${added === 1 ? 'file' : 'files'} added to ${name}.` : '', errors.join(' ')].filter(Boolean).join(' '));
  }

  // ---------------------------------------------------------------- package

  private async download(allowIncomplete: boolean): Promise<void> {
    if (!allowIncomplete) {
      const bad = firstInvalidStep(this.ctx());
      if (bad >= 0) {
        for (let i = 0; i <= bad; i++) if (!this.draft.attempted.includes(i)) this.draft.attempted.push(i);
        if (bad === this.draft.step) {
          this.freezeSummary();
          this.render();
          document.getElementById('errsum')?.focus();
        } else this.go(bad, 'errors');
        return;
      }
    }
    this.packageStatus = { kind: 'busy', text: 'Building the package…' };
    this.render();
    try {
      const d = this.draft.declaration;
      const res = await buildPackage(
        {
          parcel: this.draft.parcel,
          answers: this.compiled.answers,
          uploads: this.uploads,
          declaration: { truthful: d.truthful, signature: d.signature, signedAt: new Date().toISOString() },
        },
        { allowIncomplete },
      );
      if (!res.ok) {
        const c = res.completeness;
        this.packageStatus = {
          kind: 'error',
          text: c.tooLarge
            ? `The package could not be built: all files together are larger than ${MAX_PACKAGE_BYTES / 1024 / 1024} MB. Remove or compress some files.`
            : `The package could not be built: ${c.missing.length} required documents are missing.`,
        };
      } else {
        const blob = new Blob([res.zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = res.fileName;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        this.packageStatus = {
          kind: 'ok',
          text: `Downloaded ${res.fileName}${res.manifest.complete ? '' : ' (incomplete: some required documents are missing)'}. Nothing has been sent to the District.`,
        };
      }
    } catch (err) {
      this.packageStatus = { kind: 'error', text: `The package could not be built (${err instanceof Error ? err.message : String(err)}).` };
    }
    this.render();
  }

  // ---------------------------------------------------------------- clicks and keys

  private onClick(e: Event): void {
    const el = (e.target as Element).closest<HTMLElement>('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    switch (action) {
      case 'pick-address': {
        const m = this.search.matches[Number(el.dataset.index)];
        if (m) void this.pickMatch(m);
        document.getElementById('address-search')?.focus();
        return;
      }
      case 'back':
        this.go(this.draft.step - 1);
        return;
      case 'go':
        e.preventDefault();
        this.go(Number(el.dataset.step));
        return;
      case 'save':
        this.announce(saveDraft(this.storage, this.draft) ? 'Draft saved in this browser.' : 'The draft could not be saved in this browser.');
        el.textContent = 'Draft saved';
        setTimeout(() => {
          if (el.isConnected) el.textContent = 'Save draft';
        }, 1500);
        return;
      case 'focus': {
        e.preventDefault();
        const target = document.getElementById(el.dataset.target ?? '');
        if (target) {
          (target.closest('.f,.yn,.qset,.doc,.check,fieldset') ?? target).scrollIntoView({ block: 'center' });
          target.focus({ preventScroll: true });
        }
        return;
      }
      case 'expand': {
        // "Change", "No, change it", "My project isn't listed", "Something is wrong": show the full list.
        const key = el.dataset.key ?? '';
        if (key && !this.draft.expanded.includes(key)) this.draft.expanded.push(key);
        this.render();
        const box = document.getElementById(key === 'existing_building' ? 'existing-building' : `qf-${key.replace(/:all$/, '')}`);
        box?.querySelector<HTMLElement>('input:checked, input')?.focus();
        return;
      }
      case 'confirm-suggestion': {
        // "Yes, that's right": the District-records value becomes the applicant's answer.
        const field = el.dataset.field as QuestionField;
        const sug = suggestions(this.draft.parcel, this.draft.values)[field];
        if (sug) this.setField(field, sug.value);
        this.render();
        document.getElementById(`q-${field}-0`)?.focus();
        return;
      }
      case 'switch-demo': {
        // M4: only demolishing → a demolition permit; the other answers stay in the draft.
        setPermit(this.draft, 'DEMO');
        if (this.draft.values.work === 'demolition_only') delete this.draft.values.work;
        this.render();
        this.announce('Changed to a demolition permit.');
        document.getElementById('permit-1')?.focus();
        return;
      }
      case 'regen-summary': {
        delete this.draft.values.description;
        delete this.draft.values.description_basis;
        this.render();
        document.getElementById('description')?.focus();
        return;
      }
      case 'add-owner': {
        this.draft.owners.push({ kind: 'person', name: '' } as OwnerDraft);
        this.render();
        document.getElementById(`owner-${this.draft.owners.length - 1}-kind-0`)?.focus();
        return;
      }
      case 'remove-owner': {
        const i = Number(el.dataset.index);
        this.draft.owners.splice(i, 1);
        this.render();
        this.announce(`Owner ${i + 1} removed.`);
        document.getElementById('owners')?.querySelector<HTMLElement>('input')?.focus();
        return;
      }
      case 'remove-file': {
        const doc = el.dataset.doc;
        const name = el.dataset.name;
        this.uploads = this.uploads.filter((u) => !(u.requirementId === doc && u.name === name));
        this.render();
        this.announce(`${name ?? 'File'} removed.`);
        document.getElementById(`file-${(doc ?? '').replace(/[^a-zA-Z0-9_-]/g, '-')}`)?.focus();
        return;
      }
      case 'manual-on':
        this.draft.address.manual = true;
        this.draft.parcel = null;
        this.draft.address.rows = [];
        this.draft.address.label = null;
        this.draft.address.unitNote = null;
        if (!this.draft.address.manualStreet && this.draft.address.query) this.draft.address.manualStreet = this.draft.address.query;
        this.render();
        document.getElementById('manual-street')?.focus();
        return;
      case 'manual-off':
        this.draft.address.manual = false;
        this.render();
        document.getElementById('address-search')?.focus();
        return;
      case 'download':
        void this.download(false);
        return;
      case 'download-incomplete':
        void this.download(true);
        return;
      case 'tip': {
        const id = el.getAttribute('aria-controls');
        this.openTip = this.openTip === id ? null : id;
        this.applyTipState();
        return;
      }
      case 'start-over':
        if (window.confirm('Start a new application? Your answers and files in this browser will be cleared.')) {
          this.draft = blankDraft();
          this.uploads = [];
          this.uploadErrors = {};
          this.candidates = null;
          this.search = { matches: [], active: -1, open: false, status: '' };
          this.summary = null;
          this.go(0);
        }
        return;
    }
  }

  private onKeydown(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (t.id !== 'address-search') {
      // Enter in a text box must not submit the form unexpectedly from inside a fieldset of radios.
      return;
    }
    const s = this.search;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!s.matches.length) return;
      s.open = true;
      const n = s.matches.length;
      s.active = e.key === 'ArrowDown' ? (s.active + 1) % n : (s.active - 1 + n) % n;
      this.render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const m = s.matches[s.active >= 0 ? s.active : 0];
      if (s.open && m && (s.active >= 0 || s.matches.length === 1)) void this.pickMatch(m);
      else if (!s.open && s.matches.length) {
        s.open = true;
        this.render();
      }
    } else if (e.key === 'Escape') {
      if (s.open) {
        e.preventDefault();
        s.open = false;
        s.active = -1;
        this.render();
      }
    }
  }
}
