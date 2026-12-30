import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { USE_MOCKS } from '@/api/client';
import { useMe } from '@/api/hooks';
import { Loading } from '@/components/ui/QueryState';
import { useSession } from '@/session/SessionProvider';

/**
 * Etap ścieżki wymagany do wejścia na ekran (każdy zawiera poprzednie):
 * account - zalogowany, profile - wypełniony formularz, choice - wybrany portfel z udziałami.
 * Brakujący etap przekierowuje na wcześniejszy ekran.
 */
export type Requirement = 'account' | 'profile' | 'choice';

export function Protected({ need, children }: { need: Requirement; children: ReactNode }) {
  const me = useMe();
  const { profile, proposalId, weights } = useSession();

  // z mockami całą ścieżkę można przejść bez konta
  if (!USE_MOCKS) {
    if (me.isPending) return <Loading label="Sprawdzamy, czy jesteś zalogowany…" />;
    if (!me.data) return <Navigate to="/konto?tryb=logowanie" replace />;
  }

  if (need !== 'account' && !profile) return <Navigate to="/formularz" replace />;
  if (need === 'choice' && (!proposalId || !weights)) return <Navigate to="/portfele" replace />;

  return <>{children}</>;
}
