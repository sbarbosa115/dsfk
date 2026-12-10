import type {ReactNode} from 'react';
import {
  attachmentUrl,
  flows,
  MOVEMENT_KIND_TYPES,
  movementKind,
  movementsKey,
  movementsPath,
  movementTone,
  type Finance,
  type Movement,
  type MovementKind,
  type MovementPage,
  type MovementSplit,
} from '@/entities/finance';
import {t} from '@/shared/i18n';
import {formatDate, formatMoney} from '@/shared/lib/format';
import {useList} from '@/shared/lib/list';
import {
  Actions,
  Badge,
  ChipGroup,
  FilterBar,
  Icon,
  ListMainAction,
  ListView,
  Money,
  Row,
  type RowAction,
  RowActions,
  RowLegend,
  Stat,
} from '@/shared/ui';
import {movementsCsv} from '../model/movementsCsv';
import {movementRowActions, type MovementRowAction} from '../model/rowActions';

type KindFilter = 'ALL' | MovementKind;

/** The `type` filter a chip sends, and back: '' lists every kind. */
const kindTypes = (kind: KindFilter): string =>
  kind === 'ALL' ? '' : MOVEMENT_KIND_TYPES[kind].join(',');
const kindOf = (type: string): KindFilter =>
  (['IN', 'TRANSFER'] as const).find((k) => kindTypes(k) === type) ?? 'ALL';

/** The rows each chip lists, voided ones included (the tiles' counts leave them out). */
function listedCount(split: MovementSplit, kind: KindFilter): number {
  if (kind === 'IN') return split.depositListed;
  if (kind === 'TRANSFER') return split.transferListed;
  return split.depositListed + split.transferListed;
}

/** "Externo → Caja menor", one line per destination; the amount only when there are several. */
function FlowList({
  movement,
  money,
}: {
  movement: Movement;
  money: (amount: string) => string;
}) {
  const lines = flows(movement);
  return (
    <ul className="flow-list">
      {lines.map((flow, i) => (
        <li key={i} className="flow">
          <span className={`flow-account ${flow.from ? '' : 'flow-external'}`}>
            {flow.from ?? t('finance.external')}
          </span>
          <Icon name="arrowRight" size={16} />
          <span className="visually-hidden">{` ${t('finance.flowTo')} `}</span>
          <span className="flow-account">{flow.to}</span>
          {lines.length > 1 && (
            <span className="flow-amount">{money(flow.amount)}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** A movement's row: its proof (or asking for it), and voiding last (model/rowActions decides which). */
function MovementActions({
  movement: m,
  admin,
  onAttach,
  onVoid,
}: {
  movement: Movement;
  admin: boolean;
  onAttach: () => void;
  onVoid: () => void;
}) {
  const plan = movementRowActions(m, admin);
  const [first, ...others] = m.attachments ?? [];
  const proof = (a: NonNullable<typeof first>): RowAction => ({
    label: t('finance.proof'),
    action: 'file',
    icon: 'file',
    description: a.name,
    href: attachmentUrl(a.id),
  });
  const actions: Record<MovementRowAction, RowAction | null> = {
    attach: {
      label: t('finance.attach'),
      action: 'setup',
      icon: 'paperclip',
      onClick: onAttach,
    },
    proof: first ? proof(first) : null,
    void: {
      label: t('finance.void'),
      action: 'danger',
      icon: 'ban',
      onClick: onVoid,
    },
  };
  return (
    <RowActions
      name={`${t(`finance.type.${m.type}`)} · ${formatDate(m.date)}`}
      main={plan.main && actions[plan.main]}
      more={[
        {items: [...others.map(proof), ...plan.items.map((a) => actions[a])]},
        {items: plan.last.map((a) => actions[a])},
      ]}
    />
  );
}

/** Deposits, draws, fund assignments and carry-overs, newest first; voided ones stay, greyed out, with who voided them and why. */
export function MovementList({
  projectId,
  finance,
  onVoid,
  onAttach,
  actions,
  onDeposit,
}: {
  projectId: number;
  finance: Finance;
  onVoid: (movement: Movement) => void;
  onAttach: (movement: Movement) => void;
  /** The tab's other actions (Asignar del fondo, Usar contingencia), before its main one (QA-0005). */
  actions?: ReactNode;
  /** Registering a deposit: the main action, with "Descargar CSV" in its menu. None: CSV alone. */
  onDeposit?: () => void;
}) {
  const list = useList<Movement, {q: string; type: string}>(
    movementsKey(projectId),
    movementsPath(projectId),
    {q: '', type: ''},
  );
  const money = (amount: string) => formatMoney(amount, finance.currency);
  const admin = finance.permissions.void;
  const split = (list.data as MovementPage | null)?.summary;
  const kind = kindOf(list.filters.type);
  const shownTotal =
    kind === 'TRANSFER' ? split?.transferTotal : split?.depositTotal;

  return (
    <>
      {split && (
        <div className="stat-grid">
          <Stat
            label={t('finance.moneyIn')}
            value={money(split.depositTotal)}
            money
            tone="success"
          >
            <span className="small muted">
              {t('finance.moneyInDetail', {count: split.depositCount})}
            </span>
          </Stat>
          <Stat
            label={t('finance.moneyMoved')}
            value={money(split.transferTotal)}
            money
          >
            <span className="small muted">
              {t('finance.moneyMovedDetail', {count: split.transferCount})}
            </span>
          </Stat>
        </div>
      )}
      <FilterBar
        search={list.filters.q}
        onSearch={(q) => list.update({q})}
        searchPlaceholder={t('finance.searchMovements')}
        searchSize="narrow"
      >
        {actions}
        <ListMainAction
          list={t('finance.movements')}
          main={
            onDeposit && {
              label: t('finance.newDeposit'),
              action: 'setup',
              icon: 'plus',
              onClick: onDeposit,
            }
          }
          name={t('finance.csv.file')}
          rows={async () => movementsCsv(await list.fetchAll())}
        />
      </FilterBar>
      <div className="list-bar">
        <ChipGroup<KindFilter>
          label={t('finance.kindFilter')}
          value={kind}
          options={(['ALL', 'IN', 'TRANSFER'] as const).map((k) => ({
            value: k,
            label: t(`finance.kinds.${k}`),
            count: split && listedCount(split, k),
          }))}
          onChange={(k) => list.update({type: kindTypes(k)})}
        />
        {/* The key to the row colours only says something while a voided movement is listed. */}
        {list.data?.items.some((m) => m.voided) && (
          <RowLegend
            statuses={[{value: 'movement_voided', label: t('finance.voided')}]}
          />
        )}
      </div>
      <ListView
        list={list}
        columns={[
          t('finance.date'),
          t('finance.movement'),
          t('finance.detail'),
          t('finance.amount'),
        ]}
        showAll={{type: ''}}
        empty={t('finance.noMatches')}
        emptyAll={t('finance.noMovements')}
        renderRow={(m) => (
          <Row
            key={m.id}
            status={movementTone(m)}
            label={m.voided ? t('finance.voided') : null}
            muted={m.voided !== null && m.voided !== undefined}
          >
            <td className="nowrap">{formatDate(m.date)}</td>
            <td>
              <div className="movement-kind">
                <strong>{t(`finance.type.${m.type}`)}</strong>
                <Badge value={`movement_${movementKind(m).toLowerCase()}`}>
                  {t(`finance.kind.${movementKind(m)}`)}
                </Badge>
              </div>
              {m.method && (
                <div className="small muted">
                  {t(`finance.methods.${m.method}`)}
                  {m.reference && (
                    <>
                      {' · '}
                      <span className="nowrap">{m.reference}</span>
                    </>
                  )}
                </div>
              )}
            </td>
            <td>
              <FlowList movement={m} money={money} />
              {m.note && <div className="small muted">{m.note}</div>}
              {m.voided && (
                <div className="small">
                  {t('finance.voidedBy', {
                    by: m.voided.by,
                    date: formatDate(m.voided.at),
                    reason: m.voided.reason,
                  })}
                </div>
              )}
            </td>
            <td className="num">
              {movementKind(m) === 'IN' ? (
                <span className="amount-in">
                  <span aria-hidden="true">+ </span>
                  <Money amount={m.amount} currency={finance.currency} />
                </span>
              ) : (
                <span className="amount-moved">
                  <span aria-hidden="true">⇄ </span>
                  <Money amount={m.amount} currency={finance.currency} />
                </span>
              )}
            </td>
            <Actions>
              <MovementActions
                movement={m}
                admin={admin}
                onAttach={() => onAttach(m)}
                onVoid={() => onVoid(m)}
              />
            </Actions>
          </Row>
        )}
      />
      {shownTotal !== undefined && (
        <p className="list-total">
          <span className="muted">{t(`finance.listTotal.${kind}`)}</span>
          <strong
            className={kind === 'TRANSFER' ? 'amount-moved' : 'amount-in'}
          >
            <span aria-hidden="true">{kind === 'TRANSFER' ? '⇄ ' : '+ '}</span>
            {money(shownTotal)}
          </strong>
        </p>
      )}
    </>
  );
}
