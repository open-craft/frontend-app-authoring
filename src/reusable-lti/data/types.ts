// CMS reusable serializers at 81765a6; converted rows may have no version or context.
export type LtiVersion = 'lti_1p1' | 'lti_1p3';

export type ConfigurationContext = { type: 'course' | 'organization' | 'site'; key?: string; };

export type AgsMode = 'disabled' | 'declarative' | 'programmatic';

export type ToolKeyMode = 'public_key' | 'keyset_url';

export interface CatalogRow {
  configId: string;
  name: string;
  version: LtiVersion | null;
  createdAt: string;
  updatedAt: string;
  canManage: boolean;
  deepLinkingEnabled: boolean;
  agsMode: AgsMode;
  nrpsEnabled: boolean;
  context: ConfigurationContext | null;
}

export interface PlacementDefaults {
  displayName: string;
  enableGrading: boolean;
  gradeWeight: number;
  acceptGradesAfterDueDate: boolean;
  openToolIn: 'iframe' | 'modal' | 'new_window';
  inlineHeight: number;
  modalHeight: number;
  modalWidth: number;
  launchButtonText: string;
  sendExtraParameters: boolean;
  customParameters: string[];
  hideExternalTool: boolean;
}

export interface Privacy {
  shareUsername: boolean;
  shareFullName: boolean;
  shareEmail: boolean;
  dataSharingNotice: string;
  requireUserConfirmation: boolean;
}

export interface ConfigurationDetail extends CatalogRow, PlacementDefaults {
  description: string;
  launchUrl: string | null;
  oidcUrl: string | null;
  redirectUris: string[];
  toolKeyMode: ToolKeyMode | '' | null;
  toolKeyConfigured: boolean;
  clientId: string | null;
  deploymentId: string | null;
  deepLinkingLaunchUrl: string;
  privacy: Privacy;
  // Absent on released CMS; not consumed by the authoring-only surface.
  registrationUrls?: { loginUrl?: string; jwksUrl?: string; accessTokenUrl?: string; };
}

export interface CreateConfigurationResponse extends ConfigurationDetail {
  oneTimeCredentials?: { clientKey: string; clientSecret: string; };
}

export interface ServicesInput {
  deepLinkingEnabled?: boolean;
  deepLinkingLaunchUrl?: string | null;
  agsMode?: AgsMode;
  nrpsEnabled?: boolean;
}

interface EditableConfiguration {
  name?: string;
  description?: string | null;
  services?: ServicesInput;
  defaults?: Partial<PlacementDefaults>;
  privacy?: Partial<Privacy>;
}

export interface Lti13Settings {
  launchUrl: string;
  oidcUrl: string;
  toolKeyMode: ToolKeyMode;
  redirectUris?: string[];
  toolPublicKey?: string;
  toolKeysetUrl?: string;
}

export type CreateConfigurationInput =
  & EditableConfiguration
  & {
    name: string;
    context: ConfigurationContext;
  }
  & (
    | { version: 'lti_1p1'; lti1p1: { launchUrl: string; clientKey?: string; clientSecret?: string; }; lti1p3?: never; }
    | { version: 'lti_1p3'; lti1p3: Lti13Settings & { clientId?: string; deploymentId?: string; }; lti1p1?: never; }
  );

// Ordinary edits deliberately exclude identity and converted-row repair.
export interface UpdateConfigurationInput extends EditableConfiguration {
  lti1p1?: { launchUrl?: string; };
  lti1p3?: Partial<Lti13Settings>;
}

export interface CatalogQuery {
  search?: string;
  contextType?: ConfigurationContext['type'];
  version?: string;
  courseKey?: string;
  ordering?: 'recent' | 'name' | 'updated';
  page?: number;
}

export interface CatalogPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: CatalogRow[];
}

export type CatalogView = 'list' | 'grid';

export type CatalogFailure =
  | { state: 'unsupported'; }
  | { state: 'unauthorized'; }
  | { state: 'invalidPage'; }
  | { state: 'validation'; courseKeyError: string; }
  | { state: 'unavailable'; };
