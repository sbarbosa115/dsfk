import {describe, expect, it} from 'vitest';
import {expenseFixture} from '@/entities/expense';
import {expensesCsv} from './expensesCsv';

describe('expensesCsv', () => {
  it('writes one line per expense with the columns of the table and its status', () => {
    expect(
      expensesCsv([
        expenseFixture(),
        expenseFixture({
          paidFrom: 'PETTY_CASH',
          supplier: null,
          invoiceNumber: null,
          status: 'APPROVED',
        }),
      ]),
    ).toEqual([
      [
        'Fecha',
        'Gasto',
        'Proveedor',
        'Número de factura',
        'Etapa',
        'Categoría',
        'Pagado',
        'Monto',
        'Estado',
      ],
      [
        '2026-10-15',
        'Cemento',
        'Ferretería El Tornillo',
        'F-100',
        'Cimentación',
        'Materiales',
        'Pagado por Carlos Pérez',
        '120000,00',
        'Pendiente',
      ],
      [
        '2026-10-15',
        'Cemento',
        null,
        null,
        'Cimentación',
        'Materiales',
        'Caja menor',
        '120000,00',
        'Aprobado',
      ],
    ]);
  });
});
