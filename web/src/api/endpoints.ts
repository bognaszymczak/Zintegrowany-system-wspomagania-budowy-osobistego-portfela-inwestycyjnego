/** Zapytania do backendu, po jednej funkcji na endpoint */
import { ApiError, api } from './client';
import type {
  AssumptionsResponse,
  AuthResponse,
  AuthUser,
  BacktestResponse,
  LoginRequest,
  ProfileRequest,
  ProfileResponse,
  ProposalsResponse,
  RegisterRequest,
  RiskAssessmentRequest,
  RiskAssessmentResponse,
  SaveChoiceRequest,
  SavedChoice,
  SavedPlan,
  SavedPlansResponse,
} from './types';

export const endpoints = {
  // konto
  register: (body: RegisterRequest) => api<AuthResponse>('POST', '/auth/register', { body }),
  login: (body: LoginRequest) => api<AuthResponse>('POST', '/auth/login', { body }),
  logout: () => api<void>('POST', '/auth/logout'),
  /** Zwraca zalogowanego użytkownika albo null (brak sesji nie jest błędem) */
  me: async (): Promise<AuthUser | null> => {
    try {
      return (await api<AuthResponse>('GET', '/auth/me')).user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  // formularz wstępny
  /** Wysyła odpowiedzi z formularza, zwraca profil i granice ryzyka */
  submitProfile: (body: ProfileRequest) => api<ProfileResponse>('POST', '/profile', { body }),

  // propozycje portfeli
  /** Trzy propozycje dla profilu, `level` to poziom po korekcie użytkownika */
  getProposals: (profileId: string, level: number) =>
    api<ProposalsResponse>('GET', '/proposals', { query: { profileId, level } }),

  // dane rynkowe
  getAssumptions: () => api<AssumptionsResponse>('GET', '/market/assumptions'),
  getBacktest: (weights: readonly number[]) =>
    api<BacktestResponse>('GET', '/market/backtest', { query: { weights: weights.join(',') } }),

  // zapisane wybory
  saveChoice: (body: SaveChoiceRequest) => api<SavedChoice>('POST', '/choices', { body }),
  /** Zapisane plany zalogowanego użytkownika, od najnowszego */
  getChoices: () => api<SavedPlansResponse>('GET', '/choices'),
  getChoice: (id: string) => api<SavedPlan>('GET', `/choices/${encodeURIComponent(id)}`),
  deleteChoice: (id: string) => api<void>('DELETE', `/choices/${encodeURIComponent(id)}`),

  // ocena ryzyka
  assessRisk: (body: RiskAssessmentRequest) =>
    api<RiskAssessmentResponse>('POST', '/risk-assessment', { body }),
};
