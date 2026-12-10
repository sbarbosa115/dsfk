import {
  expenseStatusLabel,
  paidFromLabel,
  type Expense,
} from '@/entities/expense';
import {t} from '@/shared/i18n';
import {type CsvCell, csvAmount} from '@/shared/lib/csv';

/** The expenses list as a CSV: one line per expense, with the table's columns and words, and its status. */
export function expensesCsv(expenses: readonly Expense[]): CsvCell[][] {
  return [
    [
      t('finance.date'),
      t('expenses.expense'),
      t('expenses.supplier'),
      t('expenses.invoiceNumber'),
      t('finance.stage'),
      t('plan.category'),
      t('expenses.paid'),
      t('finance.amount'),
      t('common.status'),
    ],
    ...expenses.map((e) => [
      e.date,
      e.description,
      e.supplier,
      e.invoiceNumber,
      e.stage.name,
      e.category.name,
      paidFromLabel(e),
      csvAmount(e.amount),
      expenseStatusLabel(e.status),
    ]),
  ];
}
