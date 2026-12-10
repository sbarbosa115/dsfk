import {t} from '@/shared/i18n';
import type {LedgerEntry, Movement, MovementType} from '../api/financeApi';

/** Where an entry's money went (or came from): "<stage> · <category>", "Caja menor", "Contingencia", "Fondo del proyecto". */
export function entryLabel(entry: LedgerEntry): string {
  if (entry.account === 'STAGE') {
    const stage = entry.stageName ?? t('finance.unknownStage');

    return entry.categoryName ? `${stage} · ${entry.categoryName}` : stage;
  }

  return t(`finance.account.${entry.account}`);
}

/** The movement's destinations, the accounts that received money. */
export function destinations(movement: Movement): string {
  return movement.entries
    .filter((e) => !e.amount.startsWith('-'))
    .map(entryLabel)
    .join(', ');
}

/** Voided movements are tinted and say so; the rest have no status. */
export function movementTone(movement: Movement): string | null {
  return movement.voided ? 'movement_voided' : null;
}

/** Deposits, draws and fund assignments are voided by hand; carry-overs follow from completing a stage. */
export function isVoidable(movement: Movement): boolean {
  return (
    !movement.voided &&
    (movement.type === 'DEPOSIT' ||
      movement.type === 'CONTINGENCY_DRAW' ||
      movement.type === 'FUND_ASSIGNMENT')
  );
}

/** Money that came into the project (a deposit), or money moved between its accounts (the rest). */
export type MovementKind = 'IN' | 'TRANSFER';

/** The movement types each kind lists, as the movements endpoint's `type` filter takes them. */
export const MOVEMENT_KIND_TYPES: Record<
  MovementKind,
  readonly MovementType[]
> = {
  IN: ['DEPOSIT'],
  TRANSFER: ['FUND_ASSIGNMENT', 'CARRYOVER', 'CONTINGENCY_DRAW'],
};

export function movementKind(movement: Movement): MovementKind {
  return movement.type === 'DEPOSIT' ? 'IN' : 'TRANSFER';
}

/** One line of a movement: where the money came from (null: outside the project) and where it went. */
export interface Flow {
  from: string | null;
  to: string;
  amount: string;
}

/**
 * A movement as "origin → destination", one flow per account that received money. The entries are signed: the
 * negative ones are the origin, and a deposit has none.
 */
export function flows(movement: Movement): Flow[] {
  const out = movement.entries.filter((e) => e.amount.startsWith('-'));
  const from = out.length > 0 ? out.map(entryLabel).join(', ') : null;

  return movement.entries
    .filter((e) => !e.amount.startsWith('-'))
    .map((e) => ({from, to: entryLabel(e), amount: e.amount}));
}
