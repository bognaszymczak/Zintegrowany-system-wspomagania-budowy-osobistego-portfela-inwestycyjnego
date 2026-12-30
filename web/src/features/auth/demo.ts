/**
 * Konto demonstracyjne, dostępne tylko z mockami (domyślnie).
 * Ekran konta pokazuje te dane jako podpowiedź, a mock logowania (src/mocks/handlers/auth.ts) je akceptuje.
 */
export const DEMO_ACCOUNT = {
  email: 'demo@horyzont.pl',
  password: 'demo-haslo-12345',
  name: 'Anna',
} as const;
