import { useMemo, useState } from 'react';
import { format, parseISO, subMinutes } from 'date-fns';
import { IconAlertTriangle, IconSearch, IconPlus, IconCheck, IconTicket } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { extractRecordId } from '@/services/livingAppsService';
import { formatCurrency, lookupKey } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { Button } from '@/components/ui/button';

type StatusFilter = 'reserviert' | 'bezahlt';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { auffuehrungen, platzbelegungen } = data;
  const clock = useClock();
  const [query, setQuery] = useState('');
  const [selShow, setSelShow] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('reserviert');

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'reservierungen') return undefined;
      if (lookupKey(top.record.fields.status) !== 'reserviert') return undefined;
      const go = flowActionFor('reservierungen', 'status', top.record.record_id, 'bezahlt');
      return go ? { label: tx('Als bezahlt abhaken'), onClick: go } : undefined;
    },
  });
  const reservierungen = crud.enriched.reservierungen;

  const beginnOf = (showId: string | null): Date | null => {
    if (!showId) return null;
    const s = auffuehrungen.find(a => a.record_id === showId);
    return s?.fields.beginn ? parseISO(s.fields.beginn) : null;
  };

  // Freie Plätze je Aufführung = Plätze minus belegte Platzbelegungen
  const shows = useMemo(() => {
    const belegt = new Map<string, number>();
    for (const p of platzbelegungen) {
      if (lookupKey(p.fields.belegung_status) !== 'belegt') continue;
      const id = extractRecordId(p.fields.auffuehrung);
      if (id) belegt.set(id, (belegt.get(id) ?? 0) + 1);
    }
    return [...auffuehrungen]
      .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? ''))
      .map(a => {
        const total = a.fields.anzahl_plaetze ?? 120;
        const taken = belegt.get(a.record_id) ?? 0;
        return { rec: a, total, taken, free: Math.max(0, total - taken) };
      });
  }, [auffuehrungen, platzbelegungen]);

  const seatsOf = (reservierungId: string) =>
    platzbelegungen
      .filter(p => extractRecordId(p.fields.reservierung) === reservierungId && lookupKey(p.fields.belegung_status) === 'belegt')
      .map(p => `${p.fields.reihe ?? ''}${p.fields.platznummer ?? ''}`)
      .join(', ');

  const showName = (r: (typeof reservierungen)[number]) => r.auffuehrungName;
  const nameOf = (r: (typeof reservierungen)[number]) =>
    [r.fields.besucher_vorname, r.fields.besucher_nachname].filter(Boolean).join(' ');

  const open = reservierungen.filter(r => lookupKey(r.fields.status) === 'reserviert');
  const paid = reservierungen.filter(r => lookupKey(r.fields.status) === 'bezahlt');
  const gone = reservierungen.filter(r => ['verfallen', 'storniert'].includes(lookupKey(r.fields.status) ?? ''));

  const isOverdue = (r: (typeof open)[number]) => {
    const b = beginnOf(extractRecordId(r.fields.auffuehrung));
    return !!b && subMinutes(b, 15) <= clock;
  };
  const overdue = open.filter(isOverdue);
  const sumPaid = paid.reduce((s, r) => s + (r.fields.gesamtpreis ?? 0), 0);
  const sumOpen = open.reduce((s, r) => s + (r.fields.gesamtpreis ?? 0), 0);

  const q = query.trim().toLowerCase();
  const list = reservierungen
    .filter(r => lookupKey(r.fields.status) === statusFilter)
    .filter(r => !selShow || extractRecordId(r.fields.auffuehrung) === selShow)
    .filter(r => !q || (r.fields.reservierungscode ?? '').toLowerCase().includes(q) || nameOf(r).toLowerCase().includes(q))
    .sort((a, b) => {
      const ba = beginnOf(extractRecordId(a.fields.auffuehrung))?.getTime() ?? 0;
      const bb = beginnOf(extractRecordId(b.fields.auffuehrung))?.getTime() ?? 0;
      return ba - bb || nameOf(a).localeCompare(nameOf(b));
    });

  const nextShow = shows.find(s => s.rec.fields.beginn && parseISO(s.rec.fields.beginn) >= clock);
  const fmtBeginn = (s?: string) => (s ? format(parseISO(s), 'EEE dd.MM. HH:mm', { locale: dateFnsLocale() }) : '');

  const contextLine = overdue.length > 0
    ? tx`${namen(overdue.map(r => r.fields.besucher_vorname ?? ''))} haben noch nicht bezahlt — die Plätze können freigegeben werden.`
    : nextShow
      ? tx`Nächster Abend: ${nextShow.rec.fields.titel ?? ''} am ${fmtBeginn(nextShow.rec.fields.beginn)} — noch ${nextShow.free} Plätze frei.`
      : tx`Lege eine Aufführung an, damit Besucher Plätze reservieren können.`;

  const payGo = (id: string) => flowActionFor('reservierungen', 'status', id, 'bezahlt');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground mt-1">{contextLine}</p>
        </div>
        {crud.auffuehrungen.canWrite && (
          <Button onClick={() => crud.auffuehrungen.openCreate({ anzahl_plaetze: 120, preis_erwachsene: 14, preis_ermaessigt: 9 })}>
            <IconPlus size={16} className="shrink-0" />
            {tx('Aufführung anlegen')}
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="wide"
        hero={overdue.length > 0 && (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{ label: tx('Verfallen lassen'), onClick: () => crud.reservierungen.openEdit(overdue[0]) }}
          >
            <b>{namen(overdue.map(r => nameOf(r)))}</b> {tx`— nicht bezahlt, Beginn in weniger als 15 Minuten oder schon vorbei (${countOf('reservierungen', overdue.length, appLabel('reservierungen'))}).`}
          </HeroBanner>
        )}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Offen an der Kasse')}
              value={`${open.length} · ${formatCurrency(sumOpen)}`}
              tone="warning"
              icon={<IconTicket size={16} />}
              onClick={() => setStatusFilter('reserviert')}
              active={statusFilter === 'reserviert'}
            />
            <StatStripItem
              title={tx('Bezahlt')}
              value={`${paid.length} · ${formatCurrency(sumPaid)}`}
              tone="success"
              icon={<IconCheck size={16} />}
              onClick={() => setStatusFilter('bezahlt')}
              active={statusFilter === 'bezahlt'}
            />
          </StatStrip>
        }
        primary={
          <section className="rounded-2xl bg-card border border-border p-4 overflow-hidden">
            <h2 className="font-semibold mb-3">{tx('Freie Plätze je Abend')}</h2>
            {shows.length === 0 ? (
              <p className="text-sm text-muted-foreground">{tx('Noch keine Aufführung angelegt.')}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {shows.map(s => {
                  const active = selShow === s.rec.record_id;
                  const low = s.free < 10;
                  const pct = s.total ? Math.min(100, Math.round((s.taken / s.total) * 100)) : 0;
                  return (
                    <button
                      key={s.rec.record_id}
                      type="button"
                      onClick={() => setSelShow(active ? null : s.rec.record_id)}
                      className={`text-left rounded-xl border p-3 min-w-0 transition-colors ${active ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'}`}
                    >
                      <div className="text-xs text-muted-foreground truncate">{fmtBeginn(s.rec.fields.beginn)}</div>
                      <div className="font-medium truncate">{s.rec.fields.titel}</div>
                      <div className="flex items-baseline gap-1.5 mt-2">
                        <span className={`text-2xl font-semibold ${low ? 'text-red-600' : ''}`}>{s.free}</span>
                        <span className="text-sm text-muted-foreground">{tx`frei von ${s.total}`}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted mt-2 overflow-hidden">
                        <div className={`h-full ${low ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        }
        aside={
          <>
            <section className="rounded-2xl bg-card border border-border p-4 overflow-hidden min-w-0">
              <h2 className="font-semibold mb-3">{tx('Abendkasse')}</h2>
              <div className="relative mb-3">
                <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={tx('Reservierungscode oder Name')}
                  className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm"
                />
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {q ? tx('Keine Reservierung zu dieser Eingabe gefunden.') : tx('Keine Reservierungen in dieser Ansicht.')}
                </p>
              ) : (
                <ul className="divide-y divide-border max-h-96 overflow-y-auto">
                  {list.slice(0, 30).map(r => {
                    const go = lookupKey(r.fields.status) === 'reserviert' ? payGo(r.record_id) : null;
                    return (
                      <li key={r.record_id} className="flex items-center gap-2 py-2">
                        <button type="button" className="flex-1 min-w-0 text-left" onClick={() => crud.reservierungen.openDetail(r)}>
                          <div className="font-medium truncate">
                            {nameOf(r)} <span className="text-muted-foreground font-normal">· {r.fields.reservierungscode}</span>
                          </div>
                          <div className="text-xs text-muted-foreground truncate">
                            {showName(r)} · {seatsOf(r.record_id) || '—'} · {formatCurrency(r.fields.gesamtpreis ?? 0)}
                          </div>
                        </button>
                        {go && (
                          <Button size="sm" onClick={go} className="shrink-0">
                            <IconCheck size={14} className="shrink-0" />
                            {tx('Bezahlt')}
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <WorkList
              title={tx('Verfallen und storniert')}
              items={gone.slice(0, 20).map(r => ({
                id: r.record_id,
                title: nameOf(r),
                secondLine: (
                  <>
                    <span className="font-medium text-muted-foreground">{r.fields.status?.label}</span>
                    <span className="text-muted-foreground"> · {showName(r)}</span>
                  </>
                ),
              }))}
              onItemClick={id => {
                const r = gone.find(x => x.record_id === id);
                if (r) crud.reservierungen.openDetail(r);
              }}
              empty={{ text: tx('Keine verfallenen oder stornierten Reservierungen.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
