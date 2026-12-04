/**
 * Reservierung stornieren — 3-Schritt-Wizard.
 * Steps: 1) Offene Reservierung per Code wählen → 2) Belegte Plätze prüfen → 3) Stornieren & Plätze freigeben.
 * Reads: reservierungen (nur Status „reserviert"), platzbelegungen (nur „belegt", nur der gewählten Reservierung). Writes: reservierungen.status, platzbelegungen.belegung_status (über den Flow-Hook).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldNumber, fieldLookup } from '@/lib/journey';
import { useReservierungStornierenFlow } from '@/lib/journey/flows/ReservierungStornieren';
import { tx } from '@/i18n';

export default function ReservierungStornierenPage() {
  const [step, setStep] = useState(1);
  const flow = useReservierungStornierenFlow({
    steps: { reservierungen: 1, platzbelegungen: 2 },
    items: {
      reservierungen: (r, ctx) => ({
        id: r.id,
        title: fieldText(r, 'reservierungscode'),
        subtitle: [fieldText(r, 'besucher_nachname'), ctx.ref('auffuehrung')].filter(Boolean).join(' · '),
        status: fieldLookup(r, 'status') ?? undefined,
      }),
      platzbelegungen: r => ({
        id: r.id,
        title: tx`Reihe ${fieldText(r, 'reihe')}, Platz ${fieldNumber(r, 'platznummer') ?? '?'}`,
        subtitle: fieldLookup(r, 'preiskategorie')?.label,
        status: fieldLookup(r, 'belegung_status') ?? undefined,
      }),
    },
  });

  const reservierungGewaehlt = Boolean(flow.targets.reservierungen.selectedId);
  const seatCount = flow.picks.platzbelegungen.records.length;

  return (
    <IntentWizardShell
      title={tx('Reservierung stornieren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Reservierung stornieren und die Plätze wieder freigeben.'),
        needs: [tx('Reservierungscode oder Nachname')],
      }}
    >
      <WizardStep label={tx('Reservierung')} description={tx('Suche die offene Reservierung per Reservierungscode oder Nachname.')}>
        <EntitySelectStep
          {...flow.picks.reservierungen.select}
          {...flow.pick('reservierungen')}
          avatar="none"
          searchPlaceholder={tx('Reservierungscode oder Nachname …')}
          emptyText={tx('Keine offene Reservierung gefunden. Nur Reservierungen mit Status „reserviert" können storniert werden.')}
        />
      </WizardStep>
      <WizardStep label={tx('Plätze')} description={tx('Prüfe die belegten Plätze dieser Reservierung.')}>
        {reservierungGewaehlt ? (
          <div className="space-y-3">
            {!flow.picks.platzbelegungen.select.loading && (
              <p className="text-sm text-muted-foreground">
                {seatCount === 0 ? tx('Diese Reservierung hat keine belegten Plätze.') : tx`${seatCount} belegte Plätze werden freigegeben.`}
              </p>
            )}
            <EntitySelectStep
              {...flow.picks.platzbelegungen.select}
              {...flow.pick('platzbelegungen')}
              avatar="none"
              searchPlaceholder={tx('Reihe suchen …')}
              emptyText={tx('Für diese Reservierung ist kein Platz mehr belegt.')}
            />
            <StepNav onBack={() => setStep(1)} hideBack={false} nextDisabled={!flow.targets.platzbelegungen.selectedId} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
          </div>
        ) : (
          <StepNav onBack={() => setStep(1)} nextDisabled>
            {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
          </StepNav>
        )}
      </WizardStep>
      <WizardStep label={tx('Stornieren')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            confirmLabel={tx('Reservierung stornieren')}
            whatHappensNext={tx('Die Reservierung bekommt den Status „storniert", die Plätze werden wieder freigegeben.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          title={tx('Reservierung storniert')}
          next={[
            { label: tx('Weitere Reservierung stornieren'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Reservierung bezahlt abhaken'), href: '#/intents/reservierung-bezahlt-abhaken' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Die Plätze sind wieder frei und können neu vergeben werden.')}
        />
      )}
    </IntentWizardShell>
  );
}
