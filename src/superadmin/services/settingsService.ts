import api, { unwrap } from './api';
import type { AppSettings } from '../types';

interface BackendSettings {
  id?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  maxUploadSizeMb?: number;
  featureToggles?: Record<string, boolean> | null;
  privacyPolicy?: string;
  termsAndConditions?: string;
  termsOfService?: string;
  supportEmail?: string | null;
  appVersion?: string;
  maxImageUploadMb?: number;
  maxVideoUploadMb?: number;
  maxAudioUploadMb?: number;
  features?: AppSettings['features'];
}

const DEFAULT_FEATURES: AppSettings['features'] = {
  voiceCalls: true,
  videoCalls: true,
  groups: true,
  broadcasts: true,
  fileSharing: true,
  locationSharing: true,
};

function mapFromBackend(raw: BackendSettings | null | undefined): AppSettings {
  const toggles = raw?.featureToggles || {};
  const features = raw?.features
    ? { ...DEFAULT_FEATURES, ...raw.features }
    : {
        voiceCalls: toggles.voiceCalls ?? DEFAULT_FEATURES.voiceCalls,
        videoCalls: toggles.videoCalls ?? DEFAULT_FEATURES.videoCalls,
        groups: toggles.groups ?? DEFAULT_FEATURES.groups,
        broadcasts: toggles.broadcasts ?? DEFAULT_FEATURES.broadcasts,
        fileSharing: toggles.fileSharing ?? DEFAULT_FEATURES.fileSharing,
        locationSharing: toggles.locationSharing ?? DEFAULT_FEATURES.locationSharing,
      };

  const uploadMb = Number(raw?.maxUploadSizeMb ?? 25);

  return {
    appVersion: raw?.appVersion || '1.0.0',
    maintenanceMode: !!raw?.maintenanceMode,
    maintenanceMessage: raw?.maintenanceMessage || '',
    maxImageUploadMb: Number(raw?.maxImageUploadMb ?? uploadMb),
    maxVideoUploadMb: Number(raw?.maxVideoUploadMb ?? uploadMb),
    maxAudioUploadMb: Number(raw?.maxAudioUploadMb ?? uploadMb),
    features,
    privacyPolicy: raw?.privacyPolicy || '',
    termsOfService: raw?.termsOfService || raw?.termsAndConditions || '',
  };
}

function mapToBackend(payload: Partial<AppSettings>): Record<string, unknown> {
  const body: Record<string, unknown> = {};

  if (payload.maintenanceMode !== undefined) body.maintenanceMode = payload.maintenanceMode;
  if (payload.maintenanceMessage !== undefined) {
    body.maintenanceMessage = payload.maintenanceMessage;
  }
  if (payload.privacyPolicy !== undefined) body.privacyPolicy = payload.privacyPolicy;
  if (payload.termsOfService !== undefined) body.termsAndConditions = payload.termsOfService;
  if (payload.features !== undefined) body.featureToggles = payload.features;

  const uploads = [
    payload.maxImageUploadMb,
    payload.maxVideoUploadMb,
    payload.maxAudioUploadMb,
  ].filter((n): n is number => typeof n === 'number' && !Number.isNaN(n));
  if (uploads.length) {
    body.maxUploadSizeMb = Math.max(...uploads);
  }

  return body;
}

async function unwrapSettings(
  req: Promise<{ data: unknown }>,
): Promise<AppSettings> {
  const payload = await unwrap<BackendSettings | { settings: BackendSettings }>(req);
  if (payload && typeof payload === 'object' && 'settings' in payload) {
    return mapFromBackend((payload as { settings: BackendSettings }).settings);
  }
  return mapFromBackend(payload as BackendSettings);
}

/**
 * Settings service.
 *
 * Adapts Core-Backend:
 *   GET /admin/settings → { settings }
 *   PUT /admin/settings
 */
export const settingsService = {
  get: () => unwrapSettings(api.get('/admin/settings')),

  update: (payload: Partial<AppSettings>) =>
    unwrapSettings(api.put('/admin/settings', mapToBackend(payload))),
};

export default settingsService;
