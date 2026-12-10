import {flows, movementKind, type Movement} from '@/entities/finance';
import {t} from '@/shared/i18n';
import {type CsvCell, csvAmount} from '@/shared/lib/csv';

/**
 * The movements list as a CSV: one line per destination, so a split deposit sums right in a spreadsheet, with
 * the same words the table shows. Voided movements stay, marked, as they stay in the list.
 */
export function movementsCsv(movements: readonly Movement[]): CsvCell[][] {
  const header = [
    t('finance.date'),
    t('finance.movement'),
    t('finance.csv.kind'),
    t('finance.csv.from'),
    t('finance.csv.to'),
    t('finance.amount'),
    t('finance.method'),
    t('finance.reference'),
    t('finance.note'),
    t('finance.csv.status'),
  ];

  return [
    header,
    ...movements.flatMap((m) =>
      flows(m).map((flow) => [
        m.date,
        t(`finance.type.${m.type}`),
        t(`finance.kind.${movementKind(m)}`),
        flow.from ?? t('finance.external'),
        flow.to,
        csvAmount(flow.amount),
        m.method ? t(`finance.methods.${m.method}`) : null,
        m.reference,
        m.note,
        m.voided ? t('finance.voided') : null,
      ]),
    ),
  ];
}
