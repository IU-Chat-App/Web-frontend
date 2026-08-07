import api, { unwrap } from './api';
import type { AppSettings } from '../types';

const DEFAULT_FEATURES: AppSettings['features'] = {
  voiceCalls: true,
  videoCalls: true,
  groups: true,
  broadcasts: true,
  fileSharing: true,
  locationSharing: true,
};

/** Backend row shape from GET/PUT /admin/settings */
interface BackendSettingsRow {
  settings?: Record<string, unknown>;
  maintenanceMode?: boolean;
  maintenance_mode?: boolean;
  maintenanceMessage?: string;
  maintenance_message?: string;
  maxUploadSizeMb?: number;
  max_upload_size_mb?: number;
  featureToggles?: Record<string, boolean>;
  feature_toggles?: Record<string, boolean>;
  features?: Record<string, boolean>;
  privacyPolicy?: string;
  privacy_policy?: string;
  termsAndConditions?: string;
  terms_and_conditions?: string;
  termsOfService?: string;
  appVersion?: string;
  app_version?: string;
  maxImageUploadMb?: number;
  maxVideoUploadMb?: number;
  maxAudioUploadMb?: number;
}

function normalizeFeatures(toggles?: Record<string, boolean>): AppSettings['features'] {
  const t = toggles ?? {};
  return {
    voiceCalls: t.voiceCalls ?? t.voice_calls ?? DEFAULT_FEATURES.voiceCalls,
    videoCalls: t.videoCalls ?? t.video_calls ?? DEFAULT_FEATURES.videoCalls,
    groups: t.groups ?? DEFAULT_FEATURES.groups,
    broadcasts: t.broadcasts ?? DEFAULT_FEATURES.broadcasts,
    fileSharing: t.fileSharing ?? t.file_sharing ?? DEFAULT_FEATURES.fileSharing,
    locationSharing: t.locationSharing ?? t.location_sharing ?? DEFAULT_FEATURES.locationSharing,
  };
}

/** Map backend settings payload to the portal `AppSettings` contract. */
export function normalizeSettings(raw: unknown): AppSettings {
  const envelope = (raw ?? {}) as BackendSettingsRow;
  const src = (envelope.settings ?? envelope) as BackendSettingsRow;
  const uploadMb = Number(src.maxUploadSizeMb ?? src.max_upload_size_mb ?? 25) || 25;
  const toggles = (src.features ?? src.featureToggles ?? src.feature_toggles) as
    | Record<string, boolean>
    | undefined;

  return {
    appVersion: String(src.appVersion ?? src.app_version ?? ''),
    maintenanceMode: Boolean(src.maintenanceMode ?? src.maintenance_mode),
    maintenanceMessage: String(src.maintenanceMessage ?? src.maintenance_message ?? ''),
    maxImageUploadMb: Number(src.maxImageUploadMb ?? uploadMb),
    maxVideoUploadMb: Number(src.maxVideoUploadMb ?? uploadMb),
    maxAudioUploadMb: Number(src.maxAudioUploadMb ?? uploadMb),
    features: normalizeFeatures(toggles),
    privacyPolicy: String(src.privacyPolicy ?? src.privacy_policy ?? ''),
    termsOfService: String(
      src.termsOfService ?? src.termsAndConditions ?? src.terms_and_conditions ?? '',
    ),
  };
}

/** Map portal settings back to the backend PUT body. */
function denormalizeSettings(payload: Partial<AppSettings>): Record<string, unknown> {
  const body: Record<string, unknown> = {};

  if (payload.appVersion !== undefined) body.appVersion = payload.appVersion;
  if (payload.maintenanceMode !== undefined) body.maintenanceMode = payload.maintenanceMode;
  if (payload.maintenanceMessage !== undefined) body.maintenanceMessage = payload.maintenanceMessage;
  if (payload.privacyPolicy !== undefined) body.privacyPolicy = payload.privacyPolicy;
  if (payload.termsOfService !== undefined) body.termsAndConditions = payload.termsOfService;
  if (payload.features !== undefined) body.featureToggles = payload.features;

  if (payload.maxImageUploadMb !== undefined) body.maxImageUploadMb = payload.maxImageUploadMb;
  if (payload.maxVideoUploadMb !== undefined) body.maxVideoUploadMb = payload.maxVideoUploadMb;
  if (payload.maxAudioUploadMb !== undefined) body.maxAudioUploadMb = payload.maxAudioUploadMb;

  if (
    payload.maxImageUploadMb !== undefined ||
    payload.maxVideoUploadMb !== undefined ||
    payload.maxAudioUploadMb !== undefined
  ) {
    body.maxUploadSizeMb = Math.max(
      payload.maxImageUploadMb ?? 25,
      payload.maxVideoUploadMb ?? 25,
      payload.maxAudioUploadMb ?? 25,
    );
  }

  return body;
}

/**
 * Settings service. All data comes from the backend.
 *
 * Backend endpoints:
 *   GET /admin/settings
 *   PUT /admin/settings  (partial update)
 */
export const settingsService = {
  get: async (): Promise<AppSettings> => {
    const raw = await unwrap<unknown>(api.get('/admin/settings'));
    return normalizeSettings(raw);
  },
  update: async (payload: Partial<AppSettings>): Promise<AppSettings> => {
    const raw = await unwrap<unknown>(api.put('/admin/settings', denormalizeSettings(payload)));
    return normalizeSettings(raw);
  },
};

export default settingsService;
