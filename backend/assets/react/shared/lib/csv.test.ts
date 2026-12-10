import {describe, expect, it} from 'vitest';
import {csvAmount, toCsv} from './csv';

describe('toCsv', () => {
  it('splits cells by ";" and rows by CRLF, quoting only what needs it', () => {
    expect(
      toCsv([
        ['Fecha', 'Nota'],
        ['2026-12-09', 'Acero; varillas "corrugadas"'],
        ['2026-12-10', null],
      ]),
    ).toBe(
      'Fecha;Nota\r\n2026-12-09;"Acero; varillas ""corrugadas"""\r\n2026-12-10;',
    );
  });

  it('keeps a note that looks like a formula as text', () => {
    expect(toCsv([['=HYPERLINK("x")', '-5', 7]])).toBe(
      '"\'=HYPERLINK(""x"")";\'-5;7',
    );
  });

  it('writes amounts with a decimal comma', () => {
    expect(csvAmount('1500000.50')).toBe('1500000,50');
  });
});
