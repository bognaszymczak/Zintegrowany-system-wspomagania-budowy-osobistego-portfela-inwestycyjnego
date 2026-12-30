import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMe, useSavedPlans } from '@/api/hooks';
import type { SavedPlansResponse } from '@/api/types';
import { AppShell } from '@/components/AppShell';
import { Icon } from '@/components/Icon';
import { Notice } from '@/components/Notice';
import { PageHead } from '@/components/ui/PageHead';
import { QueryState } from '@/components/ui/QueryState';
import { Sheet } from '@/components/ui/Sheet';
import { usePageTitle } from '@/components/usePageTitle';
import { plansCount } from '@/features/plans/describe';
import { PlanCard } from '@/features/plans/PlanCard';
import { useStartNewPlan } from '@/features/plans/useStartNewPlan';

/** Moje plany: zapisane wybory użytkownika z podglądem, usuwaniem i startem kolejnego planu */
export function PlansPage() {
  usePageTitle('Moje plany');
  const plans = useSavedPlans();
  // po usunięciu planu z jego własnego ekranu strona dostaje nazwę w stanie nawigacji
  const location = useLocation();
  const navigate = useNavigate();
  const [removed, setRemoved] = useState<string | null>(
    (location.state as { deleted?: string } | null)?.deleted ?? null,
  );

  // stan zostaje w historii przeglądarki, więc po odczytaniu czyścimy go, żeby komunikat nie wracał po odświeżeniu
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  return (
    <AppShell>
      <main className="page">
        <PageHead
          eyebrow="Moje konto"
          title="Moje plany"
          lead="Tu są portfele zapisane po ocenie ryzyka. Każdy plan można obejrzeć, usunąć albo dodać do niego kolejny. To symulacja: nic nie kupujesz."
        />

        <QueryState query={plans} loading="Wczytujemy Twoje plany…">
          {(data) => <PlansView data={data} removed={removed} onDeleted={setRemoved} />}
        </QueryState>
      </main>
    </AppShell>
  );
}

function PlansView({
  data,
  removed,
  onDeleted,
}: {
  data: SavedPlansResponse;
  removed: string | null;
  onDeleted: (name: string) => void;
}) {
  const startNewPlan = useStartNewPlan();

  return (
    <>
      <div className="plans-top">
        <AccountCard count={data.plans.length} onAdd={startNewPlan} />
        <div role="status" className="plans-top__status">
          {removed ? (
            <Notice tone="info" icon="check">
              Usunięto plan „{removed}”.
            </Notice>
          ) : null}
        </div>
      </div>

      {data.plans.length === 0 ? (
        <Sheet className="plans-empty">
          <Icon name="pie" size={36} />
          <h2>Nie ma jeszcze zapisanych planów</h2>
          <p>
            Wypełnij krótki formularz, wybierz jedną z trzech propozycji, ustaw udziały i po ocenie ryzyka zapisz wybór.
            Pojawi się tutaj.
          </p>
          <button type="button" className="btn btn--primary" onClick={startNewPlan}>
            <Icon name="plus" size={20} strokeWidth={2.4} />
            Stwórz pierwszy plan
          </button>
        </Sheet>
      ) : (
        <ul className="plan-grid" aria-label="Zapisane plany">
          {data.plans.map((plan) => (
            <li key={plan.id}>
              <PlanCard plan={plan} onDeleted={onDeleted} />
            </li>
          ))}
        </ul>
      )}

      <p className="datanote">
        Liczby przy planach są liczone na bieżących założeniach rynkowych, więc mogą się zmieniać z dnia na dzień. To
        przykłady do analizy, a nie zalecenia inwestycyjne.
      </p>
    </>
  );
}

/** Dane konta i przycisk „Dodaj kolejny plan” */
function AccountCard({ count, onAdd }: { count: number; onAdd: () => void }) {
  const me = useMe();
  const user = me.data ?? null;
  const name = user ? (user.name ?? user.email.split('@')[0] ?? '') : 'Konto demonstracyjne';

  return (
    <section className="account" aria-label="Konto">
      <div className="account__who">
        <span className="avatar avatar--large" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <p className="account__name">{name}</p>
          <p className="account__meta">
            {user ? `${user.email} · ` : ''}
            {plansCount(count)}
          </p>
        </div>
      </div>
      <button type="button" className="btn btn--primary btn--compact" onClick={onAdd}>
        <Icon name="plus" size={20} strokeWidth={2.4} />
        Dodaj kolejny plan
      </button>
    </section>
  );
}
