import { cleanup } from "@testing-library/react";
import { createElement, type ImgHTMLAttributes } from "react";
import { afterEach, vi } from "vitest";

// ------------------------------------------------------------------
// Faux objets limités à ce qui touche l'extérieur : le routeur de Next.js
// (pas de serveur Next dans jsdom) et le composant Image (optimisation d'image).
// ------------------------------------------------------------------

export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export const navigation = { pathname: "/", search: new URLSearchParams() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.search,
  useParams: () => ({}),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
}));

vi.mock("next/image", () => ({
  default: ({ src, alt, fill, priority, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string | { src: string }; fill?: boolean; priority?: boolean }) => {
    void fill;
    void priority;
    return createElement("img", { src: typeof src === "string" ? src : src.src, alt, ...rest });
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  navigation.pathname = "/";
  navigation.search = new URLSearchParams();
});

// jsdom ne sait pas ouvrir une boîte de dialogue modale : comportement minimal du navigateur.
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

// jsdom n'a ni défilement ni URL d'aperçu de fichier.
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
URL.createObjectURL = vi.fn(() => "blob:apercu");
URL.revokeObjectURL = vi.fn();
