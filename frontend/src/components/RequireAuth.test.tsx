import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { both, collaborator, delegator } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { navigation, router } from "../../test/setup";
import { RequireAuth } from "./RequireAuth";

describe("TECH-02 Protected pages", () => {
  it("Given a visitor, When opening a protected page, Then the login page opens with a way back", async () => {
    await sessionAs(null);
    navigation.pathname = "/profile";

    render(<RequireAuth><p>Secret</p></RequireAuth>);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?redirect=%2Fprofile"));
  });

  it("Given a delegator, When opening a delegator page, Then the page is shown", async () => {
    await sessionAs(delegator);

    render(<RequireAuth role="delegator"><p>Mes offres</p></RequireAuth>);

    expect(screen.getByText("Mes offres")).toBeTruthy();
  });

  it("Given a collaborator only, When opening a delegator page, Then the page is reserved", async () => {
    await sessionAs(collaborator);

    render(<RequireAuth role="delegator"><p>Mes offres</p></RequireAuth>);

    expect(screen.getByText("Cette page est réservée aux délégueurs.")).toBeTruthy();
  });

  it("Given an account with both roles in delegator mode, When switching from a collaborator page, Then the page is shown", async () => {
    await sessionAs(both);
    fakeApi({ "PATCH /auth/active-role": { activeRole: "collaborator" } });
    render(<RequireAuth role="collaborator"><p>Mes tests</p></RequireAuth>);

    fireEvent.click(screen.getByRole("button", { name: "Passer en collaborateur" }));

    expect(await screen.findByText("Mes tests")).toBeTruthy();
  });

  it("Given a refused role switch, When switching, Then the error is announced", async () => {
    await sessionAs(both);
    fakeApi({ "PATCH /auth/active-role": apiError(403, "ROLE_NOT_OWNED") });
    render(<RequireAuth role="collaborator"><p>Mes tests</p></RequireAuth>);

    fireEvent.click(screen.getByRole("button", { name: "Passer en collaborateur" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Ce rôle n'est pas associé à votre compte.");
  });

  it("Given a logged in user whose session ends, When the page updates, Then the home page opens", async () => {
    await sessionAs(delegator);
    render(<RequireAuth><p>Secret</p></RequireAuth>);

    await sessionAs(null);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  });
});
