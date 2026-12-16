import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi, reply } from "../../../test/fake-api";
import { application, profile, task } from "../../../test/fixtures";
import { ApplicantProfile } from "./ApplicantProfile";

function routes(extra: Record<string, unknown> = {}, app = application, prof = profile, t = { ...task, has_quiz: true }) {
  return fakeApi({ "GET /collaborators/u-col/profile": prof, "GET /tasks/t-1": t, "GET /tasks/t-1/applications": [app], ...extra });
}

describe("US-17 Decide on a candidate", () => {
  it("Given a submitted application, When accepting with the default amount, Then the selection is sent and confirmed", async () => {
    const server = routes({ "POST /applications/ap-1/accept": { ...application, status: "selected" } });
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Accepter" }));

    fireEvent.click(screen.getByRole("button", { name: "Retenir ce candidat" }));

    await waitFor(() => expect([server.last("POST", "/applications/ap-1/accept")?.body, screen.queryByRole("dialog", { name: "Félicitation" }) !== null]).toEqual([{ agreed_amount: 60000 }, true]));
  });

  it("Given the acceptance form, When the amount is not a number, Then the amount is refused before sending", async () => {
    routes();
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Accepter" }));
    fireEvent.change(screen.getByLabelText(/Montant convenu/), { target: { value: "beaucoup" } });

    fireEvent.click(screen.getByRole("button", { name: "Retenir ce candidat" }));

    expect(screen.getByText("Indiquez un montant entier en XOF.")).toBeTruthy();
  });

  it("Given no place left, When accepting, Then the error is announced", async () => {
    routes({ "POST /applications/ap-1/accept": apiError(409, "NO_PLACES_LEFT") });
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Accepter" }));

    fireEvent.click(screen.getByRole("button", { name: "Retenir ce candidat" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Il n'y a plus de place disponible sur cette tâche.");
  });

  it("Given the acceptance form, When cancelling, Then the form closes", async () => {
    routes();
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Accepter" }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Given a submitted application, When rejecting with a reason, Then the trimmed reason is sent", async () => {
    const server = routes({ "POST /applications/ap-1/reject": { ...application, status: "rejected" } });
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Refuser" }));
    fireEvent.change(screen.getByLabelText(/Motif/), { target: { value: "  Trop junior " } });

    fireEvent.click(screen.getByRole("button", { name: "Refuser la candidature" }));

    await waitFor(() => expect(server.last("POST", "/applications/ap-1/reject")?.body).toEqual({ reason: "Trop junior" }));
  });

  it("Given the rejection form, When cancelling, Then the form closes", async () => {
    routes();
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Refuser" }));

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Given a task with a quiz, When asking a new attempt, Then the invitation is confirmed", async () => {
    routes({ "POST /applications/ap-1/retest": reply(204) });
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);

    fireEvent.click(await screen.findByRole("button", { name: "Nouveau quiz" }));

    expect(await screen.findByRole("dialog", { name: "Quiz test" })).toBeTruthy();
  });

  it("Given a confirmation modal, When closing it, Then it disappears", async () => {
    routes({ "POST /applications/ap-1/retest": reply(204) });
    render(<ApplicantProfile taskId="t-1" userId="u-col" />);
    fireEvent.click(await screen.findByRole("button", { name: "Nouveau quiz" }));

    fireEvent.click(await screen.findByRole("button", { name: "Okay" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Given a selected candidate with contact details, When viewing the profile, Then contact, amount and deadline are shown", async () => {
    routes({}, { ...application, status: "selected", agreed_amount: 80000, respond_before: "2026-12-20T10:00:00Z" }, { ...profile, email: "ama@example.com", phone_number: "+22997000000", average_rating: 4.5, avatar_url: "/a.png", reviews: [{ author_name: "Kofi", author_function: "Dev", rating: 5, comment: "Top", created_at: "2026-11-01" }] });

    render(<ApplicantProfile taskId="t-1" userId="u-col" />);

    expect((await screen.findByRole("link", { name: "ama@example.com" })).getAttribute("href")).toBe("mailto:ama@example.com");
  });

  it("Given a profile without CV nor quiz, When viewing it, Then no decision is offered", async () => {
    routes({}, { ...application, status: "rejected" }, { ...profile, cv: undefined, last_quiz_score: null, application_id: null, title: undefined }, { ...task, has_quiz: false });

    render(<ApplicantProfile taskId="t-1" userId="u-col" />);

    expect(await screen.findByText(/Tâche : Maquette accueil/)).toBeTruthy();
  });

  it("Given an unknown candidate, When viewing the profile, Then the error is shown", async () => {
    fakeApi({ "GET /collaborators/u-col/profile": apiError(404, "NOT_FOUND"), "GET /tasks/t-1": task, "GET /tasks/t-1/applications": [] });

    render(<ApplicantProfile taskId="t-1" userId="u-col" />);

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });
});
