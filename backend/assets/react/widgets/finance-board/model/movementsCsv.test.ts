import {describe, expect, it} from 'vitest';
import {depositFixture} from '@/entities/finance';
import {movementsCsv} from './movementsCsv';

describe('movementsCsv', () => {
  it('writes one line per destination, with the origin, the kind and the voided mark', () => {
    const assignment = depositFixture({
      id: 60,
      type: 'FUND_ASSIGNMENT',
      date: '2026-12-09',
      amount: '10000000.00',
      method: null,
      reference: null,
      note: 'Acero',
      voided: {at: '2026-12-10T10:00:00-05:00', by: 'Ana', reason: 'x'},
      entries: [
        {
          account: 'PROJECT_FUND',
          stageId: null,
          stageName: null,
          categoryId: null,
          categoryName: null,
          amount: '-10000000.00',
        },
        {
          account: 'STAGE',
          stageId: 12,
          stageName: 'Simentacion',
          categoryId: null,
          categoryName: null,
          amount: '10000000.00',
        },
      ],
    });

    expect(movementsCsv([depositFixture(), assignment])).toEqual([
      [
        'Fecha',
        'Movimiento',
        'Tipo',
        'Origen',
        'Destino',
        'Monto',
        'Medio de pago',
        'Referencia',
        'Nota',
        'Estado',
      ],
      [
        '2026-10-15',
        'Depósito',
        'Entrada',
        'Externo',
        'Cimentación · Materiales',
        '1500000,00',
        'Transferencia',
        'TRX-001',
        null,
        null,
      ],
      [
        '2026-10-15',
        'Depósito',
        'Entrada',
        'Externo',
        'Caja menor',
        '300000,00',
        'Transferencia',
        'TRX-001',
        null,
        null,
      ],
      [
        '2026-10-15',
        'Depósito',
        'Entrada',
        'Externo',
        'Contingencia',
        '200000,00',
        'Transferencia',
        'TRX-001',
        null,
        null,
      ],
      [
        '2026-12-09',
        'Asignación del fondo',
        'Traslado',
        'Fondo del proyecto',
        'Simentacion',
        '10000000,00',
        null,
        null,
        'Acero',
        'Anulado',
      ],
    ]);
  });
});
