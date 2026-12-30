import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { humanizeError } from '@/api/client';
import { useDeleteChoice, useRiskAssessment, useSaveChoice } from '@/api/hooks';
import type { RiskAssessmentRequest, RiskAssessmentResponse, SavedChoice } from '@/api/types';
import { AppShell } from '@/components/AppShell';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';
import { AssessmentDisclaimer, AssessmentReport } from '@/components/portfolio/AssessmentReport';
import { PageHead } from '@/components/ui/PageHead';
import { QueryState } from '@/components/ui/QueryState';
import { usePageTitle } from '@/components/usePageTitle';
import { useStartNewPlan } from '@/features/plans/useStartNewPlan';
import { useSession } from '@/session/SessionProvider';

/** Ekran 7: ocena ryzyka wyboru użytkownika przez model (w demo model zastępczy, docelowo ML z backendu) */
export function AssessmentPage() {
  usePageTitle('Ocena ryzyka');
  const { profile, level, proposalId, weights } = useSession();
  const request = useMemo(
    () => (profile && level && proposalId && weights ? { profileId: profile.profileId, level, proposalId, weights } : null),
    [profile, level, proposalId, weights],
  );
  const query = useRiskAssessment(request);
  if (!request) return null; // dostęp pilnuje Protected

  return (
    <AppShell stage={5}>
      <main className="page">
        <PageHead
          back={{ to: '/dopasowanie', label: 'Wróć do suwaków' }}
          eyebrow="Krok 5 · Ocena ryzyka"
          title="Ocena ryzyka Twojego wyboru"
          lead="Model sprawdził Twoją wersję portfela na tle historii rynku i obecnych warunków. To ocena statystyczna — nie prognoza ani zalecenie."
        />
        <QueryState query={query} loading="Model sprawdza Twój portfel na tle historii rynku…">
          {(data) => <AssessmentView data={data} request={request} />}
        </QueryState>
      </main>
    </AppShell>
  );
}

function AssessmentView({
  data,
  request,
}: {
  data: RiskAssessmentResponse;
  request: RiskAssessmentRequest;
}) {
  const worstPct = Math.abs(data.assessment.worstYear * 100).toFixed(0);

  return (
    <>
      <AssessmentReport data={data} />
      <NextSteps data={data} request={request} worstPct={worstPct} />
      <AssessmentDisclaimer data={data} />
    </>
  );
}

function NextSteps({
  data,
  request,
  worstPct,
}: {
  data: RiskAssessmentResponse;
  request: RiskAssessmentRequest;
  worstPct: string;
}) {
  const navigate = useNavigate();
  const startNewPlan = useStartNewPlan();
  const save = useSaveChoice();
  const remove = useDeleteChoice();
  const [saved, setSaved] = useState<SavedChoice | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSave = async () => {
    setError(null);
    try {
      setSaved(await save.mutateAsync({ ...request, weights: [...data.weights] }));
    } catch (e) {
      setError(humanizeError(e));
    }
  };
  const onUndo = async () => {
    if (!saved) return;
    setError(null);
    try {
      await remove.mutateAsync(saved.id);
      setSaved(null);
    } catch (e) {
      setError(humanizeError(e));
    }
  };

  return (
    <section className="next" aria-labelledby="next-title">
      <div className="next__copy">
        <h2 id="next-title">Co dalej?</h2>
        <p>
          Możesz zapisać ten wybór albo wrócić i go zmienić. Nic nie kupujesz: to symulacja, którą w każdej chwili poprawisz.
        </p>
        <p className="next__worst">
          Przypominamy: w złym roku ta wersja może stracić ok. {worstPct}% wartości.
        </p>
      </div>

      <div className="next__actions">
        {saved ? (
          <div className="next__saved" role="status">
            <p>
              <Icon name="check" size={18} strokeWidth={2.6} /> <b>Zapisano w Twoim panelu</b>
            </p>
            <p>Możesz do niego wrócić i go zmienić bez żadnych skutków finansowych.</p>
            <div className="next__saved-actions">
              <Link to="/plany" className="btn btn--amber">
                Zobacz moje plany
              </Link>
              <button type="button" className="btn btn--ghost" onClick={startNewPlan}>
                Dodaj kolejny plan
              </button>
            </div>
            <button type="button" className="link-button link-button--light" onClick={onUndo} disabled={remove.isPending}>
              Cofnij zapis
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn--amber btn--block" onClick={onSave} disabled={save.isPending}>
            {save.isPending ? <span className="spinner" aria-hidden="true" /> : <Icon name="check" size={20} strokeWidth={2.4} />}
            {save.isPending ? 'Zapisujemy…' : 'Zapisz ten wybór'}
          </button>
        )}
        {error ? <Notice tone="error">{error}</Notice> : null}
        <div className="next__row">
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/dopasowanie')}>
            Zmień udziały
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/portfele')}>
            Porównaj propozycje
          </button>
        </div>
        <button type="button" className="link-button link-button--light link-button--center" onClick={() => window.print()}>
          <Icon name="print" size={16} /> Wydrukuj lub zapisz raport jako PDF
        </button>
      </div>
    </section>
  );
}
