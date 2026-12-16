import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../../test/fake-api";
import { application, offer, page, task } from "../../../test/fixtures";
import { ApplicantsList } from "./ApplicantsList";
import { MyTests } from "./MyTests";
import { OfferDetail } from "./OfferDetail";
import { OffersList } from "./OffersList";
import { ProgressRing } from "./ProgressRing";
import { Stars } from "./Stars";
import { OfferStatusBadge, StatusBadge } from "./StatusBadge";
import { TasksBoard } from "./TasksBoard";

describe("US-13 Offers dashboard", () => {
  it("Given offers, When listing them, Then each offer links to its detail", async () => {
    fakeApi({ "GET /me/offers": page([offer]) });

    render(<OffersList />);

    expect((await screen.findByRole("link", { name: "Refonte du site" })).getAttribute("href")).toBe("/dashboard/offers/o-1");
  });

  it("Given no offer yet, When listing, Then an invitation to delegate is shown", async () => {
    fakeApi({ "GET /me/offers": page([]) });

    render(<OffersList />);

    expect(await screen.findByRole("link", { name: "Déléguer une tâche" })).toBeTruthy();
  });

  it("Given a search of two letters, When listing, Then the text and status are sent", async () => {
    const server = fakeApi({ "GET /me/offers": page([]) });
    render(<OffersList />);
    fireEvent.change(screen.getByLabelText("Filtrer par statut"), { target: { value: "draft" } });

    fireEvent.change(screen.getByLabelText("Rechercher une offre"), { target: { value: "lo" } });

    await waitFor(() => expect(server.last("GET", "/me/offers")?.query.toString()).toBe("q=lo&status=draft&page=1&page_size=5"));
  });

  it("Given a search without result, When listing, Then the no match message is shown", async () => {
    fakeApi({ "GET /me/offers": page([]) });
    render(<OffersList />);

    fireEvent.change(screen.getByLabelText("Rechercher une offre"), { target: { value: "zzz" } });

    expect(await screen.findByText("Aucune offre ne correspond à votre recherche.")).toBeTruthy();
  });

  it("Given a server failure, When listing offers, Then the error is shown", async () => {
    fakeApi({ "GET /me/offers": apiError(500, "INTERNAL_ERROR") });

    render(<OffersList />);

    expect(await screen.findByText("Le serveur rencontre un problème. Réessayez dans un instant.")).toBeTruthy();
  });

  it("Given a draft offer, When publishing it, Then the offer is published and reloaded", async () => {
    const server = fakeApi({ "GET /offers/o-1": { ...offer, status: "draft", budget_warning: true }, "POST /offers/o-1/publish": offer });
    render(<OfferDetail offerId="o-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Publier l'offre" }));

    await waitFor(() => expect(server.calls().filter((c) => c.path === "/offers/o-1")).toHaveLength(2));
  });

  it("Given a refused publication, When publishing, Then the error is announced", async () => {
    fakeApi({ "GET /offers/o-1": { ...offer, status: "draft" }, "POST /offers/o-1/publish": apiError(422, "VALIDATION_ERROR") });
    render(<OfferDetail offerId="o-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Publier l'offre" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });

  it("Given an assigned task, When marking it completed, Then the completion is sent", async () => {
    const server = fakeApi({ "GET /offers/o-1": { ...offer, tasks: [{ ...task, status: "assigned", has_quiz: true, applications_count: 2 }] }, "PATCH /tasks/t-1": task });
    render(<OfferDetail offerId="o-1" />);

    fireEvent.click(await screen.findByRole("button", { name: "Marquer terminée" }));

    await waitFor(() => expect(server.last("PATCH", "/tasks/t-1")?.body).toEqual({ status: "completed" }));
  });

  it("Given a draft task, When viewing the offer, Then the wizard link resumes that task", async () => {
    fakeApi({ "GET /offers/o-1": { ...offer, tasks: [{ ...task, budget: undefined, places_left: undefined }] } });

    render(<OfferDetail offerId="o-1" />);

    expect((await screen.findByRole("link", { name: "Compléter et publier" })).getAttribute("href")).toBe("/delegate/o-1?task=t-1");
  });

  it("Given an offer without task, When viewing it, Then adding a task is offered", async () => {
    fakeApi({ "GET /offers/o-1": { ...offer, description: undefined, tasks: [] } });

    render(<OfferDetail offerId="o-1" />);

    expect(await screen.findByText(/Aucune tâche dans cette offre/)).toBeTruthy();
  });

  it("Given an unknown offer, When viewing it, Then the error is shown", async () => {
    fakeApi({ "GET /offers/o-9": apiError(404, "NOT_FOUND") });

    render(<OfferDetail offerId="o-9" />);

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });
});

describe("US-13 Task tracking and history", () => {
  const tasks = [
    { ...task, id: "t-1", status: "published" as const, attachments: [{ id: "a", name: "a.pdf", type: "application/pdf", size: 1 }] },
    { ...task, id: "t-2", name: "Logo", status: "completed" as const, skills: [] },
  ];

  it("Given running and finished tasks, When tracking, Then only running tasks are listed", async () => {
    fakeApi({ "GET /me/offers": page([offer]), "GET /offers/o-1": { ...offer, tasks } });

    render(<TasksBoard mode="tracking" />);

    expect(await screen.findByText("1 pièce(s) jointe(s)")).toBeTruthy();
  });

  it("Given running and finished tasks, When reading history, Then only finished tasks are listed", async () => {
    fakeApi({ "GET /me/offers": page([offer]), "GET /offers/o-1": { ...offer, tasks } });

    render(<TasksBoard mode="history" />);

    expect(await screen.findByRole("heading", { name: "Logo" })).toBeTruthy();
  });

  it("Given no task, When tracking, Then an invitation to delegate is shown", async () => {
    fakeApi({ "GET /me/offers": page([]) });

    render(<TasksBoard mode="tracking" />);

    expect(await screen.findByRole("link", { name: "Déléguer une tâche" })).toBeTruthy();
  });

  it("Given a server failure, When reading history, Then the error is shown", async () => {
    fakeApi({ "GET /me/offers": apiError(500, "INTERNAL_ERROR") });

    render(<TasksBoard mode="history" />);

    expect(await screen.findByText("Le serveur rencontre un problème. Réessayez dans un instant.")).toBeTruthy();
  });
});

describe("US-23 My quizzes", () => {
  it("Given quizzes in every state, When listing them, Then each state and score is shown", async () => {
    fakeApi({ "GET /me/quiz-attempts": [
      { id: "1", task_name: "A", offer_name: "O", status: "completed", score: 80, date: "2026-12-01" },
      { id: "2", task_name: "B", offer_name: "O", status: "to_take", score: null, date: "2026-12-02" },
      { id: "3", task_name: "C", offer_name: "O", status: "expired", score: null, date: "2026-12-03" },
    ] });

    render(<MyTests />);

    expect((await screen.findAllByText(/^(Fait|À passer|Expiré)$/)).map((e) => e.textContent)).toEqual(["Fait", "À passer", "Expiré"]);
  });

  it("Given no quiz, When listing, Then an empty message is shown", async () => {
    fakeApi({ "GET /me/quiz-attempts": [] });

    render(<MyTests />);

    expect(await screen.findByText("Aucun test pour le moment.")).toBeTruthy();
  });

  it("Given a server failure, When listing quizzes, Then the error is shown", async () => {
    fakeApi({ "GET /me/quiz-attempts": apiError(401, "UNAUTHENTICATED") });

    render(<MyTests />);

    expect(await screen.findByText("Votre session a expiré. Reconnectez-vous.")).toBeTruthy();
  });
});

describe("US-17 Applicants of a task", () => {
  it("Given applicants, When listing them, Then each links to its profile with score and status", async () => {
    fakeApi({ "GET /tasks/t-1": task, "GET /tasks/t-1/applications": [{ ...application, candidate: { ...application.candidate!, average_rating: 4.2, avatar_url: "/a.png" } }, { ...application, id: "ap-2", candidate: undefined }] });

    render(<ApplicantsList taskId="t-1" />);

    expect((await screen.findByRole("link", { name: /Ama Kossi/ })).getAttribute("href")).toBe("/dashboard/tasks/t-1/applicants/u-col");
  });

  it("Given the rejected filter, When ticking it, Then rejected applications are asked", async () => {
    const server = fakeApi({ "GET /tasks/t-1": task, "GET /tasks/t-1/applications": [] });
    render(<ApplicantsList taskId="t-1" />);
    await screen.findByText("Aucune candidature pour le moment.");

    fireEvent.click(screen.getByRole("checkbox"));

    await waitFor(() => expect(server.last("GET", "/tasks/t-1/applications")?.query.get("include_rejected")).toBe("true"));
  });

  it("Given a task of someone else, When listing applicants, Then the error is shown", async () => {
    fakeApi({ "GET /tasks/t-1": apiError(404, "NOT_FOUND"), "GET /tasks/t-1/applications": [] });

    render(<ApplicantsList taskId="t-1" />);

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });
});

describe("TECH-06 Dashboard badges and charts", () => {
  it("Given task and offer statuses, When rendering badges, Then French labels are shown with a fallback", () => {
    const statuses = ["draft", "cancelled", "unknown"] as const;

    render(<div>{statuses.map((s) => <StatusBadge key={s} status={s as never} />)}<OfferStatusBadge status="completed" /><OfferStatusBadge status={"odd" as never} /></div>);

    expect(screen.getAllByText(/./).map((e) => e.textContent)).toEqual(["Brouillon", "Annulée", "unknown", "Terminée", "odd"]);
  });

  it("Given a score above one hundred, When drawing the ring, Then it is capped", () => {
    const value = 130;

    render(<ProgressRing value={value} label="quiz" />);

    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("100 % de réussite au quiz");
  });

  it("Given a zero score, When drawing the ring, Then only the background circle is drawn", () => {
    const value = 0;

    const { container } = render(<ProgressRing value={value} label="quiz" />);

    expect(container.querySelectorAll("circle")).toHaveLength(1);
  });

  it("Given a rating of three and a half, When drawing stars, Then it is rounded to four", () => {
    const value = 3.5;

    render(<Stars value={value} />);

    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Note : 4 sur 5");
  });
});
