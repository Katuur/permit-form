/**
 * The applicant form controller: holds state, renders the step views with a
 * DOM morph and handles events. Nothing here sends data anywhere: drafts go
 * to localStorage (without files or the MyDistrict access code) and the
 * package is built in the browser and downloaded.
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
import type { DocumentId, MechanicalQuantities, QuestionField, UploadedFile } from '../rules/contract';
import { MAX_FILES_PER_REQUIREMENT, buildPackage, hasPdfSignature, validateUpload } from '../rules/contract';
import { STEPS, specFor } from './fields';
import { morphInto } from './morph';
import { type Compiled, type Draft, type OwnerDraft, blankDraft, compile, loadDraft, saveDraft } from './state';
import { type Problem, firstInvalidStep, validateStep } from './validate';
import { asideView, formView, railView, requirementsSummary, type ViewModel } from './views';

interface Els {
  main: HTMLElement;
  rail: HTMLElement;
  aside: HTMLElement;
  live: HTMLElement;
}

const SEARCH_LIMIT = 12;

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
  private lastSummary: string | null = null;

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
      const tt = (e.target as Element).closest?.('.tt');
      if (tt) tt.classList.remove('closed');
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
    this.render();
    this.setTitle();
    void this.loadData();
  }

  // ---------------------------------------------------------------- data

  private async loadData(): Promise<void> {
    this.search.status = 'Loading the address list…';
    this.render();
    try {
      this.index = await loadAddressIndex();
      this.search.status = '';
      if (this.draft.address.query && !this.draft.parcel && !this.draft.address.label) this.runSearch(false);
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
    if (this.draft.address.rows.length > 1) void this.ensureCandidates();
  }

  private loadTable(): Promise<ParcelTable> {
    if (!this.tablePromise) {
      this.tablePromise = loadParcels();
      this.tablePromise.catch(() => (this.tablePromise = null));
    }
    return this.tablePromise;
  }

  private async ensureCandidates(): Promise<void> {
    const t = await this.loadTable();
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

  render(): void {
    this.compiled = compile(this.draft);
    const vm: ViewModel = {
      draft: this.draft,
      compiled: this.compiled,
      uploads: this.uploads,
      uploadErrors: this.uploadErrors,
      problems: this.problems(),
      search: { ...this.search, loading: !this.index, indexFailed: this.indexFailed },
      candidates: this.candidates,
      dataAsOf: this.metaDataAsOf,
      packageStatus: this.packageStatus,
    };
    morphInto(this.els.main, formView(vm).value);
    morphInto(this.els.rail, railView(vm, this.stepOk).value);
    morphInto(this.els.aside, asideView(vm).value);
    document.body.classList.toggle('showsrc', this.draft.showSources);
    saveDraft(this.storage, this.draft);
    const summary = requirementsSummary(this.compiled.evaluation);
    if (this.lastSummary !== null && summary !== this.lastSummary) this.announce(`Requirements updated: ${summary}`);
    this.lastSummary = summary;
  }

  private announce(text: string): void {
    const live = this.els.live;
    live.textContent = '';
    window.setTimeout(() => (live.textContent = text), 50);
  }

  private setTitle(): void {
    const s = STEPS[this.draft.step];
    document.title = `Step ${this.draft.step + 1} of ${STEPS.length}: ${s?.label ?? ''} – Building and trade permit application (test build)`;
  }

  private go(i: number, focus: 'heading' | 'errors' = 'heading'): void {
    this.draft.step = Math.max(0, Math.min(STEPS.length - 1, i));
    this.packageStatus = null;
    this.render();
    this.setTitle();
    window.scrollTo({ top: 0 });
    const el = focus === 'errors' ? document.getElementById('errsum') : document.getElementById('step-title');
    (el ?? document.getElementById('step-title'))?.focus({ preventScroll: true });
  }

  private continue(): void {
    const i = this.draft.step;
    if (!this.draft.attempted.includes(i)) this.draft.attempted.push(i);
    if (!this.stepOk(i)) {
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
      const list = t.value.split(/[,;\s]+/).filter(Boolean).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
      if (list.length) m[key] = list;
      else delete m[key];
    } else {
      const n = this.parseNumber(t.value, false);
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
      this.setPath(t.dataset.path, t.type === 'checkbox' ? t.checked : t.value);
      this.render();
    } else if (t.dataset.field) {
      this.updateField(t);
      this.render();
    } else if (t.dataset.mech) {
      this.updateMech(t);
      this.render();
    }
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
        ? `${matches.length === SEARCH_LIMIT ? `${SEARCH_LIMIT} or more` : matches.length} matching ${matches.length === 1 ? 'address' : 'addresses'}. Use the up and down arrow keys to choose, then press Enter.`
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
    a.manual = false;
    this.draft.parcel = null;
    this.candidates = null;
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
      if (m.rows.length === 1) {
        this.draft.parcel = toRulesParcel(t.get(m.rows[0] as number), t.dataAsOf);
        this.search.status = `Selected ${m.label}.`;
        this.announce(`Selected ${m.label}. Zone ${this.draft.parcel.zone ?? 'not recorded'}. Property details are shown below the search box.`);
      } else {
        this.candidates = describeCandidates(t, m.rows);
        this.search.status = `${m.rows.length} parcels share this address. Choose one below.`;
        this.announce(`${m.rows.length} parcels share the address ${m.label}. Choose which one the work is on.`);
      }
    } catch {
      this.search.status = 'Property details could not be loaded. Try again, or enter the address yourself.';
    }
    this.render();
  }

  private async pickParcel(row: number): Promise<void> {
    const t = await this.loadTable();
    this.draft.parcel = toRulesParcel(t.get(row), t.dataAsOf);
    this.render();
  }

  // ---------------------------------------------------------------- uploads

  private async addFiles(docId: DocumentId, files: File[]): Promise<void> {
    const errors: string[] = [];
    let added = 0;
    for (const f of files) {
      const count = this.uploads.filter((u) => u.requirementId === docId).length;
      if (count >= MAX_FILES_PER_REQUIREMENT) {
        errors.push(`${f.name} was not added: one document can have at most ${MAX_FILES_PER_REQUIREMENT} files.`);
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
          this.render();
          document.getElementById('errsum')?.focus();
        } else this.go(bad, 'errors');
        return;
      }
    }
    this.packageStatus = { kind: 'busy', text: 'Building the package…' };
    this.render();
    try {
      const res = await buildPackage({ parcel: this.draft.parcel, answers: this.compiled.answers, uploads: this.uploads }, { allowIncomplete });
      if (!res.ok) {
        this.packageStatus = { kind: 'error', text: `The package could not be built: ${res.completeness.missing.length} required documents are missing.` };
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
      case 'tip':
        el.closest('.tt')?.classList.toggle('open');
        return;
      case 'start-over':
        if (window.confirm('Start a new application? Your answers and files in this browser will be cleared.')) {
          this.draft = blankDraft();
          this.uploads = [];
          this.uploadErrors = {};
          this.candidates = null;
          this.search = { matches: [], active: -1, open: false, status: '' };
          this.go(0);
        }
        return;
    }
  }

  private onKeydown(e: KeyboardEvent): void {
    const t = e.target as HTMLElement;
    if (e.key === 'Escape') {
      const tt = t.closest('.tt');
      if (tt) {
        tt.classList.add('closed');
        tt.classList.remove('open');
        return;
      }
    }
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
