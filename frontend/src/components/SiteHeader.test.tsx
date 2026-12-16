import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi, reply } from "../../test/fake-api";
import { both, collaborator, delegator } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { navigation, router } from "../../test/setup";
import { SiteHeader } from "./SiteHeader";

describe("TECH-06 Site header", () => {
  it("Given a visitor, When rendering the header, Then the public menu and sign in links are shown", async () => {
    await sessionAs(null);

    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Se Connecter" }).getAttribute("href")).toBe("/login");
  });

  it("Given a delegator on a sub page of offers, When rendering the header, Then the offers link is current", async () => {
    await sessionAs(delegator);
    navigation.pathname = "/dashboard/offers/o-1";

    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "Mes offres" }).getAttribute("aria-current")).toBe("page");
  });

  it("Given a collaborator with unread messages, When rendering the header, Then the count is announced", async () => {
    await sessionAs({ ...collaborator, unread_messages: 3 });

    render(<SiteHeader />);

    expect(screen.getByText("3 message(s) non lu(s)")).toBeTruthy();
  });

  it("Given a logged in user, When logging out from the account menu, Then the home page opens", async () => {
    await sessionAs(delegator);
    fakeApi({ "POST /auth/logout": reply(204) });
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Mon compte" }));

    fireEvent.click(screen.getByRole("button", { name: "Se déconnecter" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });

  it("Given an account with both roles, When switching to collaborator, Then the task search opens", async () => {
    await sessionAs(both);
    fakeApi({ "PATCH /auth/active-role": { activeRole: "collaborator" } });
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Mon compte" }));

    fireEvent.click(screen.getByRole("button", { name: "Passer en collaborateur" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/tasks"));
  });

  it("Given a collaborator mode with both roles, When switching to delegator, Then the offers open", async () => {
    await sessionAs(both);
    fakeApi({ "PATCH /auth/active-role": { activeRole: "collaborator" } });
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Mon compte" }));
    fireEvent.click(screen.getByRole("button", { name: "Passer en collaborateur" }));
    fireEvent.click(await screen.findByRole("button", { name: "Mon compte" }));

    fireEvent.click(await screen.findByRole("button", { name: "Passer en délégueur" }));

    await waitFor(() => expect(router.push).toHaveBeenLastCalledWith("/dashboard/offers"));
  });

  it("Given a refused role switch, When switching, Then nothing opens", async () => {
    await sessionAs(both);
    fakeApi({ "PATCH /auth/active-role": apiError(403, "ROLE_NOT_OWNED") });
    render(<SiteHeader />);
    fireEvent.click(screen.getByRole("button", { name: "Mon compte" }));

    fireEvent.click(screen.getByRole("button", { name: "Passer en collaborateur" }));

    await waitFor(() => expect(router.push).not.toHaveBeenCalled());
  });

  it("Given the mobile menu, When opening it, Then the button offers to close it", async () => {
    await sessionAs(null);
    render(<SiteHeader />);

    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));

    expect(screen.getByRole("button", { name: "Fermer le menu" }).getAttribute("aria-expanded")).toBe("true");
  });
});
