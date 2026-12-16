import { vi } from "vitest";

// ------------------------------------------------------------------
// Fausse passerelle : remplace fetch (et XMLHttpRequest pour l'envoi de fichiers).
// On déclare les réponses par "MÉTHODE /chemin" (sans /api/v1 ni paramètres) :
//   fakeApi({ "GET /me": user, "POST /auth/login": reply(401, { error: { code: "INVALID_CREDENTIALS" } }) })
// Une route non déclarée répond 404. calls() liste les appels reçus.
// ------------------------------------------------------------------

type Reply = { status: number; body?: unknown; headers?: Record<string, string> };
type Handler = Reply | unknown | ((request: { path: string; query: URLSearchParams; body: unknown }) => Reply | unknown);

// Serveur injoignable : fetch échoue sans réponse HTTP.
export const NETWORK_DOWN = { __network: true };

export function reply(status: number, body?: unknown, headers?: Record<string, string>): Reply {
  return { __reply: true, status, body, headers } as Reply;
}

export function apiError(status: number, code: string, details?: { field: string; code: string }[]) {
  return reply(status, { error: { code, ...(details ? { details } : {}) } });
}

function isReply(value: unknown): value is Reply {
  return typeof value === "object" && value !== null && "__reply" in value;
}

export type Call = { method: string; path: string; query: URLSearchParams; body: unknown };

export function fakeApi(routes: Record<string, Handler>) {
  const received: Call[] = [];

  const resolve = (method: string, url: string, rawBody: unknown) => {
    const parsed = new URL(url, "http://site.test");
    const path = parsed.pathname.replace(/^\/api\/v1/, "");
    const body = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
    received.push({ method, path, query: parsed.searchParams, body });
    const handler = routes[`${method} ${path}`];
    if (handler === undefined) return { status: 404, body: { error: { code: "NOT_FOUND" } } } as Reply;
    const value = typeof handler === "function" ? (handler as (r: unknown) => unknown)({ path, query: parsed.searchParams, body }) : handler;
    return isReply(value) ? value : { status: value === undefined ? 204 : 200, body: value };
  };

  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? "GET"} ${new URL(url, "http://site.test").pathname.replace(/^\/api\/v1/, "")}`;
    if (routes[key] === NETWORK_DOWN) throw new TypeError("Failed to fetch");
    const { status, body, headers } = resolve(init.method ?? "GET", url, init.body);
    const text = body === undefined ? "" : JSON.stringify(body);
    return new Response(status === 204 ? null : text, { status, headers });
  }));

  class FakeXhr {
    status = 0;
    responseText = "";
    withCredentials = false;
    upload: { onprogress: ((event: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null };
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private method = "GET";
    private url = "";
    open(method: string, url: string) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader() {}
    send(form: FormData) {
      queueMicrotask(() => {
        if (this.url.includes("network-down")) {
          this.onerror?.();
          return;
        }
        this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 });
        const { status, body } = resolve(this.method, this.url, form);
        this.status = status;
        this.responseText = body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body);
        this.onload?.();
      });
    }
  }
  vi.stubGlobal("XMLHttpRequest", FakeXhr);

  return {
    calls: () => received,
    last: (method: string, path: string) => [...received].reverse().find((c) => c.method === method && c.path === path),
  };
}
