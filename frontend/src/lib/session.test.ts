import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { both, collaborator, delegator } from "../../test/fixtures";
import { api } from "./api";
import { clearSession, getServerSessionState, getSessionState, loadSession, logout, setUser, subscribe, switchRole } from "./session";

describe("TECH-02 Session store", () => {
  it("Given a server render, When reading the session, Then it is still loading", () => {
    const server = getServerSessionState;

    const state = server();

    expect(state.status).toBe("loading");
  });

  it("Given a valid cookie, When loading the session, Then the user is authenticated with the first role", async () => {
    fakeApi({ "GET /me": collaborator });

    await loadSession();

    expect(getSessionState()).toMatchObject({ status: "authenticated", activeRole: "collaborator" });
  });

  it("Given an account with both roles, When the chosen role is kept, Then it stays active after a refresh of the user", () => {
    clearSession();
    setUser(both);

    setUser({ ...both });

    expect(getSessionState().activeRole).toBe("delegator");
  });


  it("Given an account with both roles, When switching role, Then the active role changes", async () => {
    fakeApi({ "PATCH /auth/active-role": { activeRole: "collaborator" } });
    setUser(both);

    await switchRole("collaborator");

    expect(getSessionState().activeRole).toBe("collaborator");
  });

  it("Given no user, When switching role, Then the session is unchanged", async () => {
    fakeApi({ "PATCH /auth/active-role": { activeRole: "collaborator" } });
    clearSession();

    await switchRole("collaborator");

    expect(getSessionState().status).toBe("anonymous");
  });

  it("Given a logged in user, When logging out even if the server fails, Then the session is anonymous", async () => {
    fakeApi({ "POST /auth/logout": apiError(500, "INTERNAL_ERROR") });
    setUser(delegator);

    await logout().catch(() => undefined);

    expect(getSessionState().status).toBe("anonymous");
  });

  it("Given a logged in user, When a protected call answers 401, Then the session becomes anonymous", async () => {
    fakeApi({ "GET /me/cv": apiError(401, "UNAUTHENTICATED") });
    setUser(collaborator);

    await api.getCv().catch(() => undefined);

    expect(getSessionState().status).toBe("anonymous");
  });

  it("Given a subscriber, When the session changes, Then it is notified until it unsubscribes", () => {
    const seen: string[] = [];
    const unsubscribe = subscribe(() => seen.push(getSessionState().status));

    setUser(delegator);
    unsubscribe();
    clearSession();

    expect(seen).toEqual(["authenticated"]);
  });
});
