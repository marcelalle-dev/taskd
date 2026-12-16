import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { collaborator, delegator } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { router } from "../../test/setup";
import { RegisterForm } from "./RegisterForm";

function fillForm() {
  const values: Record<string, string> = { last_name: " Doe ", first_name: "Ada", phone_number: "+229 97 00 00 00", email: "ada@example.com", profession: "Cheffe", password: "motdepasse1" };
  for (const [name, value] of Object.entries(values)) {
    fireEvent.change(document.querySelector(`input[name="${name}"]`)!, { target: { name, value } });
  }
  fireEvent.click(screen.getByRole("checkbox"));
}

describe("US-03 Delegator registration form", () => {
  it("Given a filled form, When registering as a delegator, Then the phone is sent without spaces", async () => {
    await sessionAs(null);
    const server = fakeApi({ "POST /auth/register": delegator });
    render(<RegisterForm role="delegator" />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));

    await waitFor(() => expect(server.last("POST", "/auth/register")?.body).toMatchObject({ role: "delegator", last_name: "Doe", phone_number: "+22997000000", accept_cgu: true }));
  });

  it("Given a new delegator, When the account is created, Then the delegation wizard opens", async () => {
    fakeApi({ "POST /auth/register": delegator });
    render(<RegisterForm role="delegator" />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/delegate"));
  });

  it("Given an email already used, When registering, Then the conflict is announced and the field marked", async () => {
    fakeApi({ "POST /auth/register": apiError(409, "EMAIL_ALREADY_USED", [{ field: "email", code: "ALREADY_USED" }]) });
    render(<RegisterForm role="delegator" />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Un compte existe déjà avec cet email.");
  });
});

describe("US-04 Collaborator registration form", () => {
  it("Given a new collaborator, When the account is created, Then the quiz explanation is shown", async () => {
    fakeApi({ "POST /auth/register": collaborator });
    render(<RegisterForm role="collaborator" />);
    fillForm();

    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    expect(await screen.findByRole("dialog", { name: "Quiz test" })).toBeTruthy();
  });

  it("Given the quiz explanation, When confirming it, Then the profile page opens", async () => {
    fakeApi({ "POST /auth/register": collaborator });
    render(<RegisterForm role="collaborator" />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    fireEvent.click(await screen.findByRole("button", { name: "Okay" }));

    expect(router.push).toHaveBeenCalledWith("/profile");
  });

  it("Given the quiz explanation, When closing it with Escape, Then the profile page opens", async () => {
    fakeApi({ "POST /auth/register": collaborator });
    render(<RegisterForm role="collaborator" />);
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    fireEvent(await screen.findByRole("dialog"), new Event("cancel", { cancelable: true }));

    expect(router.push).toHaveBeenCalledWith("/profile");
  });

  it("Given the collaborator form, When rendering it, Then the collaborator choice is the current one", () => {
    const role = "collaborator" as const;

    render(<RegisterForm role={role} />);

    expect(screen.getByRole("link", { name: "Je réalise des tâches" }).getAttribute("aria-current")).toBe("page");
  });
});
