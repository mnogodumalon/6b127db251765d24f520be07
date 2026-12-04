/**
 * Reservierung bezahlt abhaken — 3-Schritt-Wizard für die Abendkasse.
 * Steps: 1) Offene Reservierung per Reservierungscode wählen → 2) Name, Plätze und Gesamtpreis prüfen → 3) Als bezahlt abhaken.
 * Reads: reservierungen (+ Aufführung-Name). Writes: reservierungen (status=bezahlt, bezahlt_am=jetzt) via flow.submit.
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber, fieldLookup } from '@/lib/journey';
import { useReservierungBezahltAbhakenFlow } from '@/lib/journey/flows/ReservierungBezahltAbhaken';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

export default function ReservierungBezahltAbhakenPage() {
  const [step, setStep] = useState(1);
  const flow = useReservierungBezahltAbhakenFlow({
    steps: { reservierungen: 1 },
    where: { reservierungen: r => fieldLookup(r, 'status')?.key === 'reserviert' },
    items: {
      reservierungen: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'reservierungscode'),
        subtitle: [`${fieldText(r, 'besucher_vorname')} ${fieldText(r, 'besucher_nachname')}`.trim(), ctx.ref('auffuehrung')]
          .filter(Boolean)
          .join(' · '),
      }),
    },
  });

  const search = flow.picks.reservierungen;
  const pickedId = flow.pick('reservierungen').selectedId;
  const record = pickedId ? search.recordOf(pickedId) : undefined;

  const erwachsene = record ? fieldNumber(record, 'anzahl_erwachsene') ?? 0 : 0;
  const ermaessigt = record ? fieldNumber(record, 'anzahl_ermaessigt') ?? 0 : 0;
  const gesamtpreis = record ? fieldNumber(record, 'gesamtpreis') : null;

  return (
    <IntentWizardShell
      title={tx('Reservierung bezahlt abhaken')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Reservierung an der Abendkasse finden und als bezahlt markieren.'),
        needs: [tx('Reservierungscode des Besuchers')],
      }}
    >
      <WizardStep label={tx('Reservierung')} description={tx('Gib den Reservierungscode ein oder suche nach dem Namen.')}>
        <EntitySelectStep
          {...flow.picks.reservierungen.select}
          {...flow.pick('reservierungen')}
          searchPlaceholder={tx('Reservierungscode oder Name …')}
          emptyText={tx('Keine offene Reservierung gefunden.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Stimmen Name, Plätze und Betrag? Dann kassieren.')} needs={['reservierungen']}>
        {record && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3 overflow-hidden">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{tx('Reservierungscode')}</p>
                <p className="text-2xl font-semibold tracking-wide truncate">{fieldText(record, 'reservierungscode')}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{tx('Besucher')}</p>
                <p className="font-medium truncate">
                  {`${fieldText(record, 'besucher_vorname')} ${fieldText(record, 'besucher_nachname')}`.trim()}
                </p>
                <p className="text-sm text-muted-foreground truncate">{search.refLabel(record, 'auffuehrung') ?? ''}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">{tx('Erwachsene')}</p>
                  <p className="font-medium">{erwachsene}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{tx('Ermäßigt')}</p>
                  <p className="font-medium">{ermaessigt}</p>
                </div>
              </div>
              <div className="rounded-xl bg-primary/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">{tx('Zu zahlen')}</span>
                <span className="text-2xl font-bold">{gesamtpreis != null ? formatCurrency(gesamtpreis) : '—'}</span>
              </div>
            </div>
            <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Abhaken')} />
          </div>
        )}
      </WizardStep>
      <WizardStep label={tx('Abhaken')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[
              { key: 'neuer_status', label: tx('Neuer Status'), value: tx('Bezahlt') },
              { key: 'summe', label: tx('Gesamtpreis'), value: gesamtpreis != null ? formatCurrency(gesamtpreis) : '—' },
            ]}
            whatHappensNext={tx('Die Reservierung wird als bezahlt markiert, die Zahlzeit wird gespeichert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          next={[
            { label: tx('Reservierung stornieren'), href: '#/intents/reservierung-stornieren' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
