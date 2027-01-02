declare const __FAFA_APP_VERSION__: string;
declare const __FAFA_BUILD_TIME__: string;

export const APP_VERSION: string =
  typeof __FAFA_APP_VERSION__ !== 'undefined' ? __FAFA_APP_VERSION__ : 'v1.0.0-dev';

export const APP_BUILD_TIME: string =
  typeof __FAFA_BUILD_TIME__ !== 'undefined' ? __FAFA_BUILD_TIME__ : '';

export interface UpdateCheckResult {
  updateAvailable: boolean;
  latestVersion: string | null;
}

declare global {
  interface Window {
    __FAFA_APP_READY__?: boolean;
    __FAFA_APP_VERSION__?: string;
    __FAFA_SW_UPDATE_READY__?: boolean;
    __FAFA_LATEST_VERSION__?: string | null;
    __FAFA_APPLY_SW_UPDATE__?: () => Promise<void> | void;
    __FAFA_CHECK_UPDATES__?: () => Promise<UpdateCheckResult>;
  }
}

export async function triggerManualUpdateCheck(): Promise<UpdateCheckResult> {
  if (typeof window !== 'undefined' && typeof window.__FAFA_CHECK_UPDATES__ === 'function') {
    return window.__FAFA_CHECK_UPDATES__();
  }
  return { updateAvailable: false, latestVersion: null };
}
