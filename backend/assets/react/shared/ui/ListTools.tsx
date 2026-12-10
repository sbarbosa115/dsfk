import {useState} from 'react';
import {t} from '@/shared/i18n';
import {type CsvCell, downloadCsv} from '@/shared/lib/csv';
import {errorMessage} from '@/shared/lib/errors';
import {ActionButton} from './ui';

/**
 * A row of toggle chips that filter a list by kind ("Todos", "Entradas", "Traslados"): one is always on. Pressed
 * state is announced, so it reads as a filter and not as tabs that switch the page.
 */
export function ChipGroup<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: ReadonlyArray<{value: V; label: string}>;
  onChange: (value: V) => void;
}) {
  return (
    <div className="chip-group" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`chip ${option.value === value ? 'chip-active' : ''}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * "Descargar CSV": the list as it is filtered, every page of it. `rows` fetches and lays out the file, header
 * first; `name` starts the file name, the date ends it.
 */
export function CsvButton({
  name,
  rows,
}: {
  name: string;
  rows: () => Promise<ReadonlyArray<ReadonlyArray<CsvCell>>>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      downloadCsv(name, await rows());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ActionButton
        action="file"
        size="md"
        icon="download"
        busy={busy}
        onClick={() => void download()}
      >
        {t('common.downloadCsv')}
      </ActionButton>
      {error && (
        <span className="small text-danger" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
