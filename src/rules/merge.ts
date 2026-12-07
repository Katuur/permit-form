/**
 * Several types of work on one building permit (RULES-CONTRACT.md §2.5; applicant review C2). Each work
 * is evaluated on its own and the evaluations are merged into one: the union of the permits, documents,
 * approvals, warnings, next steps and questions, merged per §2.3 (an item is firm when any work makes it
 * firm), and one set of fee lines (one building permit fee on the total value, one damage deposit).
 */
import type {
  DocumentItem,
  DocumentWhen,
  Evaluation,
  FeeItem,
  PrerequisiteItem,
  QuestionItem,
  Traceable,
  WarningItem,
  WorkType,
} from './contract';
import { departmentsFor } from './evaluate';
import { summarize } from './fees';

const uniq = <T>(xs: readonly T[]): T[] => [...new Set(xs)];

/** §2.3 merge of finished items: firm when any is firm; questions, unsure answers and notes from the flagged ones. */
export function mergeTrace<T extends Traceable>(items: readonly T[]): Traceable {
  const staffToConfirm = items.every((i) => i.staffToConfirm);
  const notes = staffToConfirm ? uniq(items.flatMap((i) => i.staffNotes ?? [])) : [];
  return {
    rowIds: uniq(items.flatMap((i) => i.rowIds)),
    staffToConfirm,
    questionIds: staffToConfirm ? uniq(items.flatMap((i) => i.questionIds)) : [],
    unsureAnswers: staffToConfirm ? uniq(items.flatMap((i) => i.unsureAnswers)) : [],
    sourceRefs: uniq(items.flatMap((i) => i.sourceRefs)),
    ...(notes.length ? { staffNotes: notes } : {}),
  };
}

/** Group items by key, keeping first-seen order. */
function groups<T>(lists: readonly (readonly T[])[], key: (x: T) => string): T[][] {
  const m = new Map<string, T[]>();
  for (const list of lists) for (const x of list) m.set(key(x), [...(m.get(key(x)) ?? []), x]);
  return [...m.values()];
}

const WHEN_ORDER: DocumentWhen[] = ['generated', 'application', 'beforeIssuance', 'beforeInspection'];
const GATE_ORDER: PrerequisiteItem['gate'][] = ['beforeApplication', 'beforeIssuance', 'beforeWork'];
const SEVERITY_ORDER: WarningItem['severity'][] = ['stop', 'warning', 'info'];
const earliest = <T>(order: readonly T[], xs: readonly T[]): T => xs.reduce((a, b) => (order.indexOf(b) < order.indexOf(a) ? b : a));

/** One damage deposit per building permit (§6.2 "at most one of"): the largest. */
const DAMAGE_DEPOSITS = new Set(['F-DEP-1', 'F-DEP-2', 'F-DEP-3', 'F-DEP-4', 'F-DEP-8']);

export function mergeEvaluations(parts: { work: WorkType; ev: Evaluation }[]): Evaluation {
  const evs = parts.map((p) => p.ev);
  const first = evs[0]!;

  const permits = groups(evs.map((e) => e.permits), (p) => p.id).map((g) => ({ ...g[0]!, ...mergeTrace(g), role: g.some((p) => p.role === 'primary') ? ('primary' as const) : g[0]!.role }));
  const documents: DocumentItem[] = groups(evs.map((e) => e.documents), (d) => d.id).map((g) => ({
    ...g[0]!,
    ...mergeTrace(g),
    when: earliest(WHEN_ORDER, g.map((d) => d.when)),
  }));
  const prerequisites: PrerequisiteItem[] = groups(evs.map((e) => e.prerequisites), (p) => p.id).map((g) => ({
    ...g[0]!,
    ...mergeTrace(g),
    gate: earliest(GATE_ORDER, g.map((p) => p.gate)),
    blocks: uniq(g.flatMap((p) => p.blocks)),
  }));
  const questions: QuestionItem[] = groups(evs.map((e) => e.questions), (q) => q.field).map((g) => ({ ...g[0]!, rowIds: uniq(g.flatMap((q) => q.rowIds)) }));
  // "You said all of the work is inside" is wrong once another work asked the site questions.
  const siteAsked = questions.some((q) => q.field === 'creek_on_site');
  const warnings: WarningItem[] = groups(evs.map((e) => e.warnings), (w) => w.id)
    .filter((g) => !(g[0]!.id === 'interior-only-work' && siteAsked))
    .map((g) => ({ ...g[0]!, ...mergeTrace(g), severity: earliest(SEVERITY_ORDER, g.map((w) => w.severity)) }));
  const nextSteps = groups(evs.map((e) => e.nextSteps), (n) => n.id).map((g) => ({ ...g[0]!, ...mergeTrace(g) }));

  // Fees: the building permit fee and application fee follow the whole project, so a solar line (the
  // solar-only minimum) never stands in for them when solar is combined with other work.
  const order = [...parts].sort((a, b) => Number(a.work === 'solar') - Number(b.work === 'solar')).map((p) => p.ev);
  const feeGroups = groups(order.map((e) => e.fees), (f) => `${f.id}#${f.index ?? 0}`);
  let fees: FeeItem[] = feeGroups.map((g) => {
    const pick = g[0]!.id === 'F-BP-1' || g[0]!.id === 'F-BP-2' ? g[0]! : g.reduce((a, b) => ((b.amount ?? -Infinity) > (a.amount ?? -Infinity) ? b : a));
    return { ...pick, ...mergeTrace(g) };
  });
  if (fees.some((f) => f.id === 'F-BP-1')) fees = fees.filter((f) => f.id !== 'F-BP-R1');
  const deposits = fees.filter((f) => DAMAGE_DEPOSITS.has(f.id));
  if (deposits.length > 1) {
    const keep = deposits.reduce((a, b) => ((b.amount ?? -Infinity) > (a.amount ?? -Infinity) ? b : a));
    fees = fees.filter((f) => !DAMAGE_DEPOSITS.has(f.id) || f === keep);
  }

  return {
    permits,
    documents,
    prerequisites,
    departments: departmentsFor(permits, prerequisites, documents),
    questions,
    fees,
    feeSummary: summarize(fees),
    warnings,
    nextSteps,
    meta: first.meta,
  };
}
