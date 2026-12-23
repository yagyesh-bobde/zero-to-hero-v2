/// <reference types="vite/client" />
declare module 'virtual:r2n-sandbox/web' {
  const script: string;
  export default script;
}
declare module 'virtual:r2n-sandbox/rn' {
  const script: string;
  export default script;
}
declare module 'react-native' {
  import type { ComponentType } from 'react';
  export const View: ComponentType<Record<string, unknown>>;
}
