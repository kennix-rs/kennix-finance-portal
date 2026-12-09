/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The KENNIX API, e.g. https://3-106-109-132.sslip.io/api/v1 (default http://localhost:8000/api/v1). */
  readonly VITE_API_URL?: string
  /** `true` shows the preview Finance logins on a deployed build (they show in `npm run dev` only by default). */
  readonly VITE_PREVIEW_LOGINS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
