import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '@/api/client';
import { useRiskAssessment, useSavedPlan } from '@/api/hooks';
import type { RiskAssessmentRequest, SavedPlan } from '@/api/types';
import { AppShell } from '@/components/AppShell';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';
import { RiskScale } from '@/components/charts/RiskScale';
import { afterYears } from '@/components/charts/geometry';
import { AssessmentDisclaimer, AssessmentReport } from '@/components/portfolio/AssessmentReport';
import { HoldingsList } from '@/components/portfolio/HoldingsList';
import { LimitList } from '@/components/portfolio/LimitList';
import { DataNote } from '@/components/ui/DataNote';
import { KvList, type KvItem } from '@/components/ui/Kv';
import { PageHead } from '@/components/ui/PageHead';
import { Pill } from '@/components/ui/Pill';
import { Loading, QueryState } from '@/components/ui/QueryState';
import { Sheet } from '@/components/ui/Sheet';
import { usePageTitle } from '@/components/usePageTitle';
import { percentRound, rangeTys, zl } from '@/domain/portfolio/format';
import { findProposal } from '@/domain/portfolio/proposals';
import { pct, profileByLevel } from '@/domain/profiles';
import { DeletePlan } from '@/features/plans/DeletePlan';
import {
  formatSavedDate,
  goalLabel,
  portfolioLabel,
  savingsLine,
  targetLine,
  weightChanges,
} from '@/features/plans/describe';
import { useStartNewPlan } from '@/features/plans/useStartNewPlan';

/** Podgląd zapisanego planu: co zostało wybrane, z czego się składa i pełna ocena ryzyka */
export function PlanDetailPage() {
  const { planId } = useParams();
  const query = useSavedPlan(planId);
  usePageTitle(query.data ? `Plan: ${goalLabel(query.data.goal)}` : 'Plan');

  return (
    <AppShell>
      <main className="page">
        {query.error instanceof ApiError && query.error.status === 404 ? (
          <PlanMissing />
        ) : (
          <QueryState query={query} loading="Wczytujemy plan…">
            {(plan) => <PlanDetail plan={plan} />}
          </QueryState>
        )}
      </main>
    </AppShell>
  );
}

/** Plan o takim adresie nie istnieje (np. został usunięty na innym urządzeniu) */
function PlanMissing() {
  return (
    <>
      <PageHead title="Nie znaleziono planu" back={{ to: '/plany', label: 'Wróć do moich planów' }} />
      <Notice tone="warn">Ten plan nie istnieje albo został już usunięty.</Notice>
    </>
  );
}

function PlanDetail({ plan }: { plan: SavedPlan }) {
  const navigate = useNavigate();
  const startNewPlan = useStartNewPlan();
  const name = goalLabel(plan.goal);
  const proposal = findProposal(plan.proposalId);
  const profile = profileByLevel(plan.level);
  const changes = weightChanges(plan);
  const { plan: savings } = plan;

  const request = useMemo<RiskAssessmentRequest>(
    () => ({ profileId: plan.profileId, level: plan.level, proposalId: plan.proposalId, weights: plan.weights }),
    [plan],
  );
  const assessment = useRiskAssessment(request);

  const numbers: KvItem[] = [
    {
      label: `Typowy wynik ${afterYears(savings.years)}`,
      value: zl(plan.medianPLN),
      sub: `zakres ${rangeTys(plan.p10PLN, plan.p90PLN)}`,
    },
  ];
  if (savings.targetPLN !== null && plan.goalProbability !== null) {
    numbers.push({ label: `Szansa na ${zl(savings.targetPLN, 1000)}`, value: percentRound(plan.goalProbability) });
  }
  numbers.push(
    { label: 'Najgorszy rok w symulacji', value: pct(plan.worstYear, 1) },
    { label: 'Koszt roczny', value: `ok. ${pct(plan.annualCost, 2)}` },
  );

  return (
    <>
      <PageHead
        back={{ to: '/plany', label: 'Wróć do moich planów' }}
        eyebrow={`Plan zapisany ${formatSavedDate(plan.savedAt)}`}
        title={name}
        badge={<Pill tone="teal">{portfolioLabel(plan)}</Pill>}
        lead={`${targetLine(savings)}. ${savingsLine(savings)}.`}
      />

      <div className="layout layout--aside-first">
        <div className="layout__main">
          <Sheet title="Twój wybór krok po kroku" sub="Tak powstał ten plan: od profilu, przez portfel, do ustawienia udziałów.">
            <ol className="choice-steps">
              <li>
                <span className="choice-steps__n" aria-hidden="true">
                  1
                </span>
                <div>
                  <h3>Profil inwestora</h3>
                  <p>
                    <b>
                      {plan.profileName} ({plan.level} z 5)
                    </b>
                  </p>
                  <p className="choice-steps__sub">
                    Granice: akcje do {pct(profile.maxEquity)}, jeden instrument do {pct(profile.maxPosition)}, największy
                    spadek do {pct(profile.maxDrawdown)}.
                  </p>
                </div>
              </li>
              <li>
                <span className="choice-steps__n" aria-hidden="true">
                  2
                </span>
                <div>
                  <h3>Wybrany portfel</h3>
                  <p>
                    <b>{plan.proposalName}</b>
                  </p>
                  {proposal ? <p className="choice-steps__sub">{proposal.idea}</p> : null}
                </div>
              </li>
              <li>
                <span className="choice-steps__n" aria-hidden="true">
                  3
                </span>
                <div>
                  <h3>Ustawienie udziałów</h3>
                  {changes.length === 0 ? (
                    <p>
                      <b>Bez zmian</b> względem propozycji
                    </p>
                  ) : (
                    <>
                      <p>
                        <b>Dostosowane suwakami</b>, zmieniono {changes.length}{' '}
                        {changes.length === 1 ? 'udział' : changes.length < 5 ? 'udziały' : 'udziałów'}:
                      </p>
                      <ul className="choice-steps__changes">
                        {changes.map((change) => (
                          <li key={change.id}>
                            <span>{change.name}</span>
                            <b>
                              {change.from}% → {change.to}%
                            </b>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </li>
            </ol>
          </Sheet>

          <Sheet title="Z czego się składa" sub="Siedem rodzajów instrumentów w czterech grupach. Udziały sumują się do 100%.">
            <HoldingsList weights={plan.weights} />
          </Sheet>
        </div>

        <aside className="layout__aside" aria-label="Podsumowanie planu">
          <div className="pick">
            <div className="pick__head">
              <p className="pick__eyebrow">Zapisany plan</p>
              <p className="pick__name">{portfolioLabel(plan)}</p>
            </div>
            <div className="pick__body">
              <RiskScale level={plan.sri} word={plan.sriWord} />
              <KvList items={numbers} />

              <div className="pick__block">
                <h3>{plan.withinLimits ? 'Mieści się w limitach profilu' : 'Wychodzi poza limity profilu'}</h3>
                {assessment.data ? (
                  <LimitList check={assessment.data.assessment.limits} />
                ) : assessment.error ? null : (
                  <Loading label="Sprawdzamy limity…" />
                )}
              </div>

              <div className="pick__actions">
                <button type="button" className="btn btn--primary btn--block" onClick={startNewPlan}>
                  <Icon name="plus" size={20} strokeWidth={2.4} />
                  Dodaj kolejny plan
                </button>
                <Link to="/plany" className="btn btn--secondary btn--block">
                  Wróć do moich planów
                </Link>
                <button type="button" className="link-button link-button--center" onClick={() => window.print()}>
                  <Icon name="print" size={16} /> Wydrukuj lub zapisz jako PDF
                </button>
                <DeletePlan
                  planId={plan.id}
                  name={name}
                  onDeleted={() => navigate('/plany', { state: { deleted: name } })}
                />
              </div>
              <DataNote asOf={plan.asOf}>Liczone na bieżących założeniach, to nie zalecenie.</DataNote>
            </div>
          </div>
        </aside>
      </div>

      <h2 className="section-title">Ocena ryzyka tego planu</h2>
      <QueryState query={assessment} loading="Model sprawdza ten plan na tle historii rynku…">
        {(data) => (
          <>
            <AssessmentReport data={data} />
            <AssessmentDisclaimer data={data} />
          </>
        )}
      </QueryState>
    </>
  );
}
