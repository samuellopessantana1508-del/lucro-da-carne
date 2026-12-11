export const GA4_ID = "G-YV09EJ3Y02";
const layer = "lucroAnalyticsLayer";
const preferenceKey = "ldc:ga4-preference:v1";
export const ga4PreferenceChanged = "ldc:ga4-preference";
const disabledKey = `ga-disable-${GA4_ID}`;
type Preference = "yes" | "no";
type GaWindow = Window & {
  lucroAnalyticsLayer?: IArguments[];
  [disabledKey]?: boolean;
};
type SafeParams = Record<string, string>;

const publicRoutes = new Set(["/", "/blog", "/calculadora", "/planos", "/conta", "/historico", "/dashboard"]);

export function measurementPath(path: string): string | null {
  if (publicRoutes.has(path) || /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path)) return path;
  if (/^\/lote\/[^/]+$/.test(path)) return "/lote";
  return null;
}

export function measurementReferrer(raw: string, ownOrigin: string): string | undefined {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    if (url.origin !== ownOrigin) return `${url.origin}/`;
    const path = measurementPath(url.pathname);
    return path ? `${ownOrigin}${path}` : undefined;
  } catch {
    return undefined;
  }
}

export function getGa4Preference(): Preference | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(preferenceKey);
    if (value === "yes" || value === "no") return value;
  } catch {
    // Não presumir autorização se o armazenamento não estiver disponível.
  }
  return inMemoryPreference;
}

let inMemoryPreference: Preference | null = null;
let initialized = false;
let latestPage: string | null = null;
let currentReferrer: string | undefined;

function command(...args: unknown[]) {
  void args;
  const w = window as GaWindow;
  // eslint-disable-next-line prefer-rest-params -- formato de fila documentado para o Google tag
  (w.lucroAnalyticsLayer ??= []).push(arguments);
}

function start() {
  if (getGa4Preference() !== "yes") return false;
  const w = window as GaWindow;
  w[disabledKey] = false;
  if (initialized) return true;
  initialized = true;
  command("consent", "default", {
    analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  });
  command("js", new Date());
  command("config", GA4_ID, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}&l=${layer}`;
  script.async = true;
  document.head.appendChild(script);
  return true;
}

export function setGa4Preference(value: Preference) {
  inMemoryPreference = value;
  try {
    window.localStorage.setItem(preferenceKey, value);
  } catch {
    // A escolha continua válida na página aberta.
  }
  (window as GaWindow)[disabledKey] = value !== "yes";
  if (value === "no") {
    latestPage = null;
    currentReferrer = undefined;
    if (initialized) command("consent", "update", { analytics_storage: "denied" });
  } else if (initialized) {
    command("consent", "update", { analytics_storage: "granted" });
  }
  window.dispatchEvent(new Event(ga4PreferenceChanged));
}

export function trackGa4Page(pathname: string) {
  const path = measurementPath(pathname);
  if (!path || typeof window === "undefined" || !start()) return;
  const address = `${window.location.origin}${path}`;
  if (address === latestPage) return;
  currentReferrer = latestPage ?? measurementReferrer(document.referrer, window.location.origin);
  latestPage = address;
  command("event", "page_view", {
    send_to: GA4_ID, page_location: address, page_referrer: currentReferrer ?? "",
  });
}

export function trackGa4Event(name: string, parameters: SafeParams = {}): boolean {
  if (typeof window === "undefined" || getGa4Preference() !== "yes") return false;
  const path = measurementPath(window.location.pathname);
  if (!path) return false;
  trackGa4Page(path);
  command("event", name, {
    ...parameters,
    send_to: GA4_ID,
    page_location: `${window.location.origin}${path}`,
    page_referrer: currentReferrer ?? "",
  });
  return true;
}
