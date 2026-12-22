// Google Analytics 4. There is no cookie banner.
// Europe and browsers sending Global Privacy Control: nothing loads unless the visitor turns it on.
// Everywhere else: loads by default, with an opt-out button at the bottom of every page.
// Microsoft Clarity was removed on Dec 22, 2026.

const GA_ID = "G-P5KJYS00PY";
const STORAGE_KEY = "kv-cookie-choice";
const LIVE_HOSTS = ["knightvzn.ai", "www.knightvzn.ai"];

export type CookieChoice = "granted" | "denied";

type TrackingWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const w = window as unknown as TrackingWindow;
let loaded = false;

export const getChoice = (): CookieChoice | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
};

const needsOptIn = () => {
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return true;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/(Nicosia|Famagusta)|Africa\/Ceuta|Arctic\/)/.test(zone);
  } catch {
    return true;
  }
};

const addScript = (src: string) => {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
};

const load = () => {
  if (loaded || !LIVE_HOSTS.includes(window.location.hostname)) return;
  loaded = true;

  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // gtag.js expects the arguments object itself, not an array
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  w.gtag("js", new Date());
  w.gtag("config", GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
};

const clearTrackingCookies = (names = /^(_ga|_clck|_clsk)/) => {
  document.cookie.split(";").forEach((pair) => {
    const name = pair.split("=")[0].trim();
    if (names.test(name)) {
      const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      document.cookie = expired;
      document.cookie = `${expired}; domain=.knightvzn.ai`;
    }
  });
};

export const saveChoice = (choice: CookieChoice) => {
  sessionChoice = choice;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage is blocked: the choice still applies to this page view.
  }
  if (choice === "granted") {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = false;
    load();
    return;
  }
  if (loaded) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
  }
  clearTrackingCookies();
};

export const trackEvent = (name: string, params: Record<string, string> = {}) => {
  if (!loaded || !analyticsOn()) return;
  w.gtag?.("event", name, params);
};

let sessionChoice: CookieChoice | null = null;
export const analyticsOn = () => {
  const choice = sessionChoice ?? getChoice();
  return choice === "granted" || (choice === null && !needsOptIn());
};

export const initAnalytics = () => {
  clearTrackingCookies(/^(_clck|_clsk)/);
  if (analyticsOn()) load();

  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest?.("a");
    if (link?.href.startsWith("https://calendly.com/")) {
      trackEvent("book_call_click", { page_path: window.location.pathname });
    }
  });
};
