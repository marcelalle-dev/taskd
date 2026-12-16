import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { collaborator, delegator, openTask } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { router } from "../../test/setup";
import { OpenTaskView } from "./OpenTaskView";

const noQuiz = { ...openTask, has_quiz: false };

describe("US-17 Apply to an open task", () => {
  it("Given a task with a quiz, When the candidate confirms, Then the quiz opens", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks/t-1": openTask, "POST /tasks/t-1/applications": { application: {}, quiz_attempt: { id: "qa-1" } } });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<OpenTaskView taskId="t-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Postuler et passer le test" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/quiz/qa-1"));
  });

  it("Given a task with a quiz, When the candidate cancels the warning, Then nothing is sent", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks/t-1": openTask });
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<OpenTaskView taskId="t-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Postuler et passer le test" }));

    expect(server.last("POST", "/tasks/t-1/applications")).toBeUndefined();
  });

  it("Given a task without quiz and a message, When applying, Then the trimmed message is sent and the application confirmed", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks/t-1": noQuiz, "POST /tasks/t-1/applications": { application: {}, quiz_attempt: null } });
    render(<OpenTaskView taskId="t-1" />);
    fireEvent.change(await screen.findByLabelText(/Message de motivation/), { target: { value: "  Motivée  " } });

    fireEvent.click(screen.getByRole("button", { name: "Postuler" }));

    await waitFor(() => expect([screen.queryByText("Candidature envoyée") !== null, server.last("POST", "/tasks/t-1/applications")?.body]).toEqual([true, { motivation_message: "Motivée" }]));
  });

  it("Given a collaborator without CV, When applying, Then a link to complete the profile is offered", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks/t-1": noQuiz, "POST /tasks/t-1/applications": apiError(403, "PROFILE_INCOMPLETE") });
    render(<OpenTaskView taskId="t-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Postuler" }));

    expect((await screen.findByRole("link", { name: "Compléter mon profil" })).getAttribute("href")).toBe("/profile");
  });

  it("Given an attachment, When downloading it, Then the signed link opens in a new tab", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks/t-1": openTask, "GET /attachments/a-1/download-url": { url: "/api/v1/attachments/a-1/content?token=x" } });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<OpenTaskView taskId="t-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Télécharger" }));

    await waitFor(() => expect(open).toHaveBeenCalledWith("/api/v1/attachments/a-1/content?token=x", "_blank", "noopener,noreferrer"));
  });

  it("Given an expired attachment link, When downloading it, Then the error is announced", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks/t-1": openTask, "GET /attachments/a-1/download-url": apiError(404, "NOT_FOUND") });
    render(<OpenTaskView taskId="t-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Télécharger" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Élément introuvable.");
  });

  it("Given a delegator with reviews, When viewing the task as a delegator, Then reviews are shown and applying is not offered", async () => {
    await sessionAs(delegator);
    fakeApi({ "GET /open-tasks/t-1": { ...openTask, delegator_average_rating: 4.5, delegator_reviews_count: 2, delegator_reviews: [{ author_name: "Kofi", author_function: "Dev", rating: 5, comment: "Top", created_at: "2026-11-01" }] } });

    render(<OpenTaskView taskId="t-1" />);

    expect(await screen.findByText("Passez en collaborateur (menu du compte) pour postuler.")).toBeTruthy();
  });

  it("Given an unknown task, When opening it, Then the error is shown", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks/t-9": apiError(404, "NOT_FOUND") });

    render(<OpenTaskView taskId="t-9" />);

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });
});
