import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./certificateConfig";

// Engagement notes for the Nigeria 2027 poll, from the homepage.
//
// Sends "home_view" to the poll_track database function when the homepage
// shows the poll ribbon. Fire and forget: nothing waits for it, and if it
// fails the page carries on. Nothing about votes, and no personal data.
// The tab's visit code is shared with the poll page (same key in
// sessionStorage), so a visit from the homepage to the poll can be followed
// as one journey. It is forgotten when the tab is closed.

const URL = SUPABASE_URL + "/rest/v1/rpc/poll_track";

function visitCode(): string | null {
  try {
    let s = sessionStorage.getItem("dlpoll-session");
    if (!s || !/^[0-9a-f-]{36}$/.test(s)) {
      s = crypto.randomUUID();
      sessionStorage.setItem("dlpoll-session", s);
    }
    return s;
  } catch {
    return null;
  }
}

function device(): string {
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const small = Math.min(screen.width || innerWidth, screen.height || innerHeight);
  if (coarse) return small < 600 ? "mobile" : "tablet";
  return innerWidth < 600 ? "mobile" : "desktop";
}

const SOCIAL =
  /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|t\.co|twitter\.com|x\.com|linkedin\.com|lnkd\.in|whatsapp\.com|wa\.me|tiktok\.com|youtube\.com|youtu\.be|telegram\.org|t\.me|threads\.net|snapchat\.com)$/;
const SEARCH =
  /(^|\.)(google\.[a-z.]+|bing\.com|yahoo\.com|duckduckgo\.com|yandex\.[a-z.]+|baidu\.com|ecosia\.org|search\.brave\.com)$/;

function source(): { source: string; ref_host: string | null } {
  let host = "";
  try {
    host = document.referrer ? new window.URL(document.referrer).hostname.toLowerCase() : "";
  } catch {
    host = "";
  }
  if (!host) return { source: "direct", ref_host: null };
  if (/(^|\.)dataleadafrica\.com$/.test(host)) return { source: "dla_site", ref_host: null };
  if (SEARCH.test(host)) return { source: "search", ref_host: host };
  if (SOCIAL.test(host)) return { source: "social", ref_host: host };
  return { source: "other", ref_host: host };
}

export function trackHomeView(): void {
  try {
    const e = { event: "home_view", session: visitCode(), device: device(), ...source() };
    fetch(URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: "Bearer " + SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ e }),
    }).catch(() => {});
  } catch {
    // Never let a note get in the way of the page.
  }
}
