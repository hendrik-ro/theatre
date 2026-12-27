// Augment Vite's static import.meta.env with the variables this app uses.
// Vite only inlines variables prefixed with VITE_ into the client bundle.
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
