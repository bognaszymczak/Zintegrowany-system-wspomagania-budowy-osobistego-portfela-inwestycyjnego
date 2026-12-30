import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveDraft } from '@/features/onboarding/draft';
import { STEP_COUNT } from '@/features/onboarding/steps';
import { useSession } from '@/session/SessionProvider';

/**
 * Start kolejnego planu: czyści stan ścieżki (profil, wybrany portfel, udziały) i otwiera formularz.
 * Ostatnie odpowiedzi wracają do formularza jako szkic, więc zmienia się tylko to, co się różni w nowym planie.
 */
export function useStartNewPlan() {
  const session = useSession();
  const navigate = useNavigate();
  const { answers, reset } = session;

  return useCallback(() => {
    if (answers) saveDraft({ values: answers, step: 1, maxStep: STEP_COUNT });
    reset();
    navigate('/formularz');
  }, [answers, reset, navigate]);
}
