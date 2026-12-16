import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../../test/fake-api";
import { offer, skills, task } from "../../../test/fixtures";
import { router } from "../../../test/setup";
import { TaskWizard } from "./TaskWizard";

const draft = { ...task, has_quiz: true };
const quiz = { title: "Test rapide", locked: false, questions: [{ statement: "Question courte ?", duration_seconds: 30, options: [{ label: "Oui", is_correct: true }, { label: "Non", is_correct: false }] }] };
const newTaskRoutes = (extra: Record<string, unknown> = {}) =>
  fakeApi({ "GET /offers/o-1": offer, "POST /offers/o-1/tasks": task, "PATCH /tasks/t-1": task, "GET /skills": skills, "POST /tasks/t-1/publish": task, ...extra });
const draftRoutes = (extra: Record<string, unknown> = {}) =>
  fakeApi({ "GET /offers/o-1": offer, "GET /tasks/t-1": draft, "GET /tasks/t-1/quiz": quiz, "PATCH /tasks/t-1": task, "GET /skills": skills, "PUT /tasks/t-1/quiz": quiz, "POST /tasks/t-1/publish": task, ...extra });

const next = () => fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
const heading = (text: string) => screen.findByRole("heading", { name: text });

async function fillStepOne() {
  fireEvent.change(await screen.findByLabelText("Titre de la tâche (5 à 120 caractères)"), { target: { name: "name", value: "Maquette accueil" } });
  fireEvent.change(screen.getByLabelText("Description (30 caractères minimum)"), { target: { name: "description", value: "Une description assez longue pour passer la règle." } });
  fireEvent.change(screen.getByLabelText("Date limite (au plus tôt demain)"), { target: { name: "deadline", value: "2099-06-30" } });
}

// Avance l'assistant jusqu'à l'étape voulue (1 = pièces jointes, 2 = compétences, 3 = tests).
async function reach(step: 1 | 2 | 3) {
  await screen.findByLabelText("Titre de la tâche (5 à 120 caractères)");
  next();
  await heading("Faites parvenir des pièces jointes nécessaires à votre collaborateur");
  if (step === 1) return;
  next();
  await heading("Précisez les compétences attendues");
  if (step === 2) return;
  await screen.findByRole("button", { name: "Développement web" });
  next();
  await heading("Préparez un petit test pour vos postulants");
}

describe("US-13 Delegate a task step by step", () => {
  it("Given an unknown offer, When opening the wizard, Then a way back to the offers is offered", async () => {
    fakeApi({ "GET /offers/o-9": apiError(404, "NOT_FOUND") });

    render(<TaskWizard offerId="o-9" />);

    expect((await screen.findByRole("link", { name: "Retour à mes offres" })).getAttribute("href")).toBe("/dashboard/offers");
  });

  it("Given an empty first step, When going next, Then the fields are reported", async () => {
    newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await screen.findByLabelText("Titre de la tâche (5 à 120 caractères)");

    next();

    expect(screen.getByText("Le titre doit faire entre 5 et 120 caractères.")).toBeTruthy();
  });

  it("Given a filled first step, When going next, Then the task is created in the offer", async () => {
    const server = newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();

    fireEvent.submit(screen.getByLabelText("Titre de la tâche (5 à 120 caractères)").closest("form")!);

    await waitFor(() => expect(server.last("POST", "/offers/o-1/tasks")?.body).toMatchObject({ name: "Maquette accueil", deadline: expect.stringMatching(/^2099-06-(30|29)T/) }));
  });

  it("Given a task name already used, When going next, Then the conflict is announced", async () => {
    newTaskRoutes({ "POST /offers/o-1/tasks": apiError(422, "VALIDATION_ERROR", [{ field: "name", code: "TOO_SHORT" }]) });
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();

    next();

    expect((await screen.findByRole("alert")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });

  it("Given the first step, When cancelling, Then the offer page opens", async () => {
    newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await screen.findByLabelText("Titre de la tâche (5 à 120 caractères)");

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(router.push).toHaveBeenCalledWith("/dashboard/offers/o-1");
  });

  it("Given a file still uploading, When going next, Then the wizard asks to wait", async () => {
    newTaskRoutes({ "POST /tasks/t-1/attachments": { id: "a-1", name: "brief.pdf", type: "application/pdf", size: 1 } });
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();
    next();
    await heading("Faites parvenir des pièces jointes nécessaires à votre collaborateur");
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["x"], "brief.pdf")] } });

    next();

    expect(screen.getByRole("alert").textContent).toBe("Patientez jusqu'à la fin de l'envoi des fichiers.");
  });

  it("Given a new task without skills, When leaving the skills step, Then the missing choices are reported", async () => {
    newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();
    await reach(2);

    next();

    expect([screen.queryByText("Choisissez entre 1 et 8 compétences."), screen.queryByText("Choisissez le niveau requis.")].every(Boolean)).toBe(true);
  });

  it("Given invalid budgets and places, When leaving the skills step, Then each field is reported", async () => {
    newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();
    await reach(2);
    fireEvent.change(screen.getByLabelText("Budget minimum de la tâche (XOF)"), { target: { value: "abc" } });
    fireEvent.change(screen.getByLabelText("Budget maximum de la tâche (XOF)"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Nombre de places (collaborateurs à retenir)"), { target: { value: "0" } });

    next();

    expect([screen.queryByText("Indiquez un montant minimum (entier en XOF)."), screen.queryByText("Indiquez un montant maximum (entier en XOF)."), screen.queryByText("Au moins une place.")].every(Boolean)).toBe(true);
  });

  it("Given a resumed draft, When saving the skills step, Then skills, level, budget and places are sent", async () => {
    const server = draftRoutes();
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    const patch = server.calls().filter((c) => c.method === "PATCH").at(-1);

    expect(patch?.body).toEqual({ skill_ids: ["s-1"], required_level: "advanced", budget: { currency: "XOF", min: 60000, max: 90000 }, places_count: 1 });
  });

  it("Given a server refusal on the skills step, When going next, Then the error is announced", async () => {
    let patches = 0;
    draftRoutes({ "PATCH /tasks/t-1": () => (++patches === 1 ? task : apiError(422, "VALIDATION_ERROR")) });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(2);
    await screen.findByRole("button", { name: "Développement web" });

    next();

    expect((await screen.findByRole("alert")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });

  it("Given a resumed draft whose quiz is too short, When publishing, Then the total duration rule is announced", async () => {
    draftRoutes();
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    expect((await screen.findByRole("alert")).textContent).toBe("La durée totale du test doit être comprise entre 60 et 3600 secondes.");
  });

  it("Given quiz questions without a title, When publishing, Then a title is required", async () => {
    draftRoutes();
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);
    fireEvent.change(screen.getByLabelText("Titre du test"), { target: { value: " " } });

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Donnez un titre au test.");
  });

  it("Given a valid quiz taken meanwhile, When publishing, Then the lock is announced", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": { ...quiz, questions: [{ ...quiz.questions[0], duration_seconds: 90 }] }, "PUT /tasks/t-1/quiz": apiError(409, "QUIZ_LOCKED") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Ce test ne peut plus être modifié : un candidat l'a déjà passé.");
  });

  it("Given a valid quiz, When publishing, Then the quiz is saved before the task is published", async () => {
    const server = draftRoutes({ "GET /tasks/t-1/quiz": { ...quiz, questions: [{ ...quiz.questions[0], duration_seconds: 90 }] } });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    await waitFor(() => expect(server.calls().slice(-2).map((c) => `${c.method} ${c.path}`)).toEqual(["PUT /tasks/t-1/quiz", "POST /tasks/t-1/publish"]));
  });

  it("Given a locked quiz, When publishing, Then the task is published without touching the quiz", async () => {
    const server = draftRoutes({ "GET /tasks/t-1/quiz": { ...quiz, locked: true } });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    await waitFor(() => expect([screen.queryByRole("dialog", { name: "Félicitation" }) !== null, server.last("PUT", "/tasks/t-1/quiz")]).toEqual([true, undefined]));
  });

  it("Given a draft whose quiz cannot be read, When reaching the last step, Then the quiz starts empty", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);

    await reach(3);

    expect(screen.getByText(/Le test est facultatif/)).toBeTruthy();
  });

  it("Given a publication refused, When publishing, Then the error is announced", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND"), "POST /tasks/t-1/publish": apiError(422, "VALIDATION_ERROR") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);

    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });

  it("Given a published task, When choosing to add another task, Then a fresh wizard opens", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);
    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter une tâche" }));

    expect(router.push).toHaveBeenCalledWith(expect.stringMatching(/^\/delegate\/o-1\?n=\d+$/));
  });

  it("Given a published task, When choosing to add another offer, Then the offer form opens", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);
    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter une offre" }));

    expect(router.push).toHaveBeenCalledWith("/delegate");
  });

  it("Given a published task, When choosing to see the offer, Then the offer page opens", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);
    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    fireEvent.click(await screen.findByRole("button", { name: "Voir l'offre" }));

    expect(router.push).toHaveBeenCalledWith("/dashboard/offers/o-1");
  });

  it("Given the confirmation, When closing it with Escape, Then the offer page opens", async () => {
    draftRoutes({ "GET /tasks/t-1/quiz": apiError(404, "NOT_FOUND") });
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(3);
    fireEvent.click(screen.getByRole("button", { name: "Publier la tâche" }));

    fireEvent(await screen.findByRole("dialog"), new Event("cancel", { cancelable: true }));

    expect(router.push).toHaveBeenCalledWith("/dashboard/offers/o-1");
  });

  it("Given the second step, When going back, Then the first step is shown again", async () => {
    draftRoutes();
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(1);

    fireEvent.click(screen.getByRole("button", { name: "Précédent" }));

    expect(await heading("Décrivez la tâche à confier à votre collaborateur")).toBeTruthy();
  });

  it("Given the third step, When clicking the first finished step, Then the first step is shown", async () => {
    draftRoutes();
    render(<TaskWizard offerId="o-1" draftTaskId="t-1" />);
    await reach(2);

    fireEvent.click(screen.getByRole("button", { name: /^Tâches/ }));

    expect(await heading("Décrivez la tâche à confier à votre collaborateur")).toBeTruthy();
  });

  it("Given a new task back on the first step, When going next again, Then the task is updated not duplicated", async () => {
    const server = newTaskRoutes();
    render(<TaskWizard offerId="o-1" />);
    await fillStepOne();
    await reach(1);
    fireEvent.click(screen.getByRole("button", { name: "Précédent" }));
    await heading("Décrivez la tâche à confier à votre collaborateur");

    next();

    await waitFor(() => expect(server.calls().filter((c) => c.path.startsWith("/offers/o-1/tasks") || c.method === "PATCH").map((c) => c.method)).toEqual(["POST", "PATCH"]));
  });
});
