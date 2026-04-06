/** A WireMock stub mapping definition. */
export interface StubMapping {
  id: string;
  uuid: string;
  name?: string;
  priority?: number;
  persistent?: boolean;
  scenarioName?: string;
  requiredScenarioState?: string;
  newScenarioState?: string;
  request: RequestPattern;
  response: ResponseDefinition;
}

/** Request matching pattern for a stub. */
export interface RequestPattern {
  method?: string;
  url?: string;
  urlPath?: string;
  urlPattern?: string;
  urlPathPattern?: string;
  queryParameters?: Record<string, MatchPattern>;
  headers?: Record<string, MatchPattern>;
  cookies?: Record<string, MatchPattern>;
  bodyPatterns?: MatchPattern[];
  basicAuthCredentials?: { username: string; password: string };
}

/** A single match condition (e.g. equalTo, contains, matches). */
export interface MatchPattern {
  equalTo?: string;
  contains?: string;
  matches?: string;
  doesNotMatch?: string;
  equalToJson?: string;
  matchesJsonPath?: string;
  equalToXml?: string;
  matchesXPath?: string;
  absent?: boolean;
  caseInsensitive?: boolean;
}

/** Response definition for a stub. */
export interface ResponseDefinition {
  status?: number;
  statusMessage?: string;
  body?: string;
  bodyFileName?: string;
  jsonBody?: unknown;
  base64Body?: string;
  headers?: Record<string, string>;
  fixedDelayMilliseconds?: number;
  proxyBaseUrl?: string;
  transformers?: string[];
  fault?: string;
}

/** A stub mapping extended with client-side disabled state. */
export interface DisplayMapping extends StubMapping {
  disabled?: boolean;
}

/** Paginated list of stub mappings returned by GET /__admin/mappings. */
export interface MappingsResponse {
  mappings: StubMapping[];
  meta: {
    total: number;
  };
}

/** A single entry in the request journal. */
export interface ServedStub {
  id: string;
  request: LoggedRequest;
  responseDefinition: ResponseDefinition;
  wasMatched: boolean;
}

/** A logged HTTP request. */
export interface LoggedRequest {
  url: string;
  absoluteUrl: string;
  method: string;
  clientIp: string;
  headers: Record<string, string>;
  cookies: Record<string, string>;
  browserProxyRequest: boolean;
  loggedDate: number;
  bodyAsBase64: string;
  body: string;
  loggedDateString: string;
}

/** Paginated list of served stubs returned by GET /__admin/requests. */
export interface RequestsResponse {
  requests: ServedStub[];
  meta: {
    total: number;
  };
  requestJournalDisabled: boolean;
}
