import type { Ctx, Out } from './engine';

/**
 * One permit area's rules. Phases run in this order for every module:
 * permits → prerequisites → documents → registered professionals (rp.ts) →
 * guidance (warnings and next steps, which may read emitted documents).
 * Fees (fees.ts) and questions (questions.ts) run last.
 */
export interface RuleModule {
  permits?(c: Ctx, out: Out): void;
  prerequisites?(c: Ctx, out: Out): void;
  documents?(c: Ctx, out: Out): void;
  guidance?(c: Ctx, out: Out): void;
}
