import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { collaborator, delegator } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { router } from "../../test/setup";
import { LoginForm } from "./LoginForm";

function fill(identifier: string, password: string) {
  fireEvent.change(screen.getByLabelText("Nom d'utilisateur ou email"), { target: { name: "identifier", value: identifier } });
  fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { name: "password", value: password } });
}

describe("US-05 Login form", () => {
  it("Given empty fields, When submitting, Then the fields are reported without calling the API", () => {
    const server = fakeApi({});
    render(<LoginForm />);

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    expect([screen.getByText("Saisissez votre mot de passe.") !== null, server.calls().length]).toEqual([true, 0]);
  });

  it("Given a delegator account, When logging in, Then the offers dashboard opens", async () => {
    await sessionAs(null);
    fakeApi({ "POST /auth/login": delegator });
    render(<LoginForm />);
    fill(" ada@example.com ", "secret");

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/dashboard/offers"));
  });

  it("Given a collaborator coming from a protected page, When logging in, Then that page opens again", async () => {
    await sessionAs(null);
    fakeApi({ "POST /auth/login": collaborator });
    render(<LoginForm redirectTo="/profile" />);
    fill("ama@example.com", "secret");

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
  });

  it("Given wrong credentials, When logging in, Then the French error is announced", async () => {
    fakeApi({ "POST /auth/login": apiError(401, "INVALID_CREDENTIALS") });
    render(<LoginForm />);
    fill("ada@example.com", "mauvais");

    fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Identifiant ou mot de passe incorrect.");
  });
});
