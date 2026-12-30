/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" = dane z mocków, "false" = prawdziwe API */
  readonly VITE_USE_MOCKS?: string;
  /** Prefiks adresów API w przeglądarce, domyślnie "/api" */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
