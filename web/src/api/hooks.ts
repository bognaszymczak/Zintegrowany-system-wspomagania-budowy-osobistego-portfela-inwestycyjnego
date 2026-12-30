/** Hooki TanStack Query używane przez komponenty */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { endpoints } from './endpoints';
import type {
  LoginRequest,
  ProfileRequest,
  RegisterRequest,
  RiskAssessmentRequest,
  SaveChoiceRequest,
  SavedPlansResponse,
} from './types';

export const ME_KEY = ['me'] as const;
/** Zapisane plany: lista pod tym kluczem, pojedynczy plan pod [klucz, id] */
export const CHOICES_KEY = ['choices'] as const;

/** Zalogowany użytkownik (null, gdy brak sesji) */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: () => endpoints.me(),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: RegisterRequest) => endpoints.register(body),
    onSuccess: ({ user }) => {
      queryClient.removeQueries({ queryKey: CHOICES_KEY });
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: LoginRequest) => endpoints.login(body),
    onSuccess: ({ user }) => {
      queryClient.removeQueries({ queryKey: CHOICES_KEY });
      queryClient.setQueryData(ME_KEY, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => endpoints.logout(),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: CHOICES_KEY });
      queryClient.setQueryData(ME_KEY, null);
    },
  });
}

/** Wysłanie formularza wstępnego. */
export function useSubmitProfile() {
  return useMutation({
    mutationFn: (request: ProfileRequest) => endpoints.submitProfile(request),
  });
}

const MINUTE = 60_000;

/** Założenia rynkowe dla silnika */
export function useAssumptions() {
  return useQuery({
    queryKey: ['assumptions'],
    queryFn: () => endpoints.getAssumptions(),
    staleTime: 60 * MINUTE,
  });
}

/** Trzy propozycje dla profilu, wyłączone do czasu poznania profilu */
export function useProposals(profileId: string | null, level: number | null) {
  return useQuery({
    queryKey: ['proposals', profileId, level],
    queryFn: () => endpoints.getProposals(profileId as string, level as number),
    enabled: Boolean(profileId) && level !== null,
    staleTime: 10 * MINUTE,
  });
}

/** Symulacja wsteczna portfela */
export function useBacktest(weights: readonly number[] | null) {
  return useQuery({
    queryKey: ['backtest', weights],
    queryFn: () => endpoints.getBacktest(weights as readonly number[]),
    enabled: weights !== null,
    staleTime: 60 * MINUTE,
  });
}

/** Ocena ryzyka wyboru użytkownika */
export function useRiskAssessment(request: RiskAssessmentRequest | null) {
  return useQuery({
    queryKey: ['risk-assessment', request],
    queryFn: () => endpoints.assessRisk(request as RiskAssessmentRequest),
    enabled: request !== null,
    staleTime: 5 * MINUTE,
  });
}

/** Zapis wyboru (POST /api/choices), lista planów odświeża się po zapisie */
export function useSaveChoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveChoiceRequest) => endpoints.saveChoice(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHOICES_KEY });
    },
  });
}

/** Usunięcie zapisanego wyboru (DELETE /api/choices/{id}), plan znika też z listy w pamięci podręcznej */
export function useDeleteChoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => endpoints.deleteChoice(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<SavedPlansResponse>(
        CHOICES_KEY,
        (list) => list && { plans: list.plans.filter((plan) => plan.id !== id) },
      );
      void queryClient.invalidateQueries({ queryKey: CHOICES_KEY, exact: true });
    },
  });
}

/** Zapisane plany zalogowanego użytkownika (od najnowszego) */
export function useSavedPlans() {
  return useQuery({
    queryKey: CHOICES_KEY,
    queryFn: () => endpoints.getChoices(),
  });
}

/** Jeden zapisany plan, wyłączony do czasu poznania identyfikatora */
export function useSavedPlan(id: string | undefined) {
  return useQuery({
    queryKey: [...CHOICES_KEY, id],
    queryFn: () => endpoints.getChoice(id as string),
    enabled: Boolean(id),
    retry: false,
  });
}
