import {useState} from 'react';
import {t} from '@/shared/i18n';
import {type CsvCell, downloadCsv} from '@/shared/lib/csv';
import {errorMessage} from '@/shared/lib/errors';
import {type RowAction, RowActions} from './RowActions';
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
  /** `count`: how many rows the chip lists, beside its label. */
  options: ReadonlyArray<{value: V; label: string; count?: number}>;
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
          {option.count !== undefined && (
            <>
              {' '}
              <span className="chip-count">{option.count}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * A list's main action with "Descargar CSV" in its menu ("Registrar depósito ▾"): the list as it is filtered, every
 * page of it. Without a main action (who may only look), "Descargar CSV" is a button of its own. `rows` fetches and
 * lays out the file, header first; `name` starts the file name, the date ends it; `list` names the list for the
 * menu's button.
 */
export function ListMainAction({
  list,
  main,
  name,
  rows,
}: {
  list: string;
  main?: RowAction | false | null;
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
      {error && (
        <span className="small text-danger" role="alert">
          {error}
        </span>
      )}
      {main ? (
        <RowActions
          name={list}
          size="md"
          main={main}
          more={[
            {
              items: [
                {
                  label: t('common.downloadCsv'),
                  action: 'file',
                  icon: 'download',
                  description: t('common.downloadCsvHelp'),
                  busy,
                  onClick: () => void download(),
                },
              ],
            },
          ]}
        />
      ) : (
        <ActionButton
          action="file"
          size="md"
          icon="download"
          busy={busy}
          onClick={() => void download()}
        >
          {t('common.downloadCsv')}
        </ActionButton>
      )}
    </>
  );
}
