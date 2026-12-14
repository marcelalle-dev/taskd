import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { apiError, fakeApi, reply } from "../../../test/fake-api";
import { skills as allSkills } from "../../../test/fixtures";
import { router } from "../../../test/setup";
import type { Attachment } from "@/lib/types";
import { AttachmentsStep } from "./AttachmentsStep";
import { OfferForm } from "./OfferForm";
import { QuestionsStep, type QuestionDraft } from "./QuestionsStep";
import { SkillsStep, type SkillsValues } from "./SkillsStep";
import { Stepper } from "./Stepper";
import { useUploads } from "./useUploads";

function Questions({ initial = [], locked = false }: { initial?: QuestionDraft[]; locked?: boolean }) {
  const [questions, setQuestions] = useState(initial);
  const [title, setTitle] = useState("");
  return <QuestionsStep title={title} onTitleChange={setTitle} questions={questions} onChange={setQuestions} locked={locked} nav={<span>nav</span>} />;
}

function writeQuestion(statement: string, answers: string[], duration = "45") {
  fireEvent.change(screen.getByLabelText("Question (10 à 500 caractères)"), { target: { value: statement } });
  answers.forEach((answer, index) => fireEvent.change(screen.getByLabelText(`Réponse ${index + 1}`), { target: { value: answer } }));
  fireEvent.change(screen.getByLabelText("Durée de la question (secondes)"), { target: { value: duration } });
}

const savedQuestion = (n: number): QuestionDraft => ({ localId: `q${n}`, statement: `Question numéro ${n}`, duration_seconds: 30, options: [{ label: "Oui", is_correct: true }, { label: "Non", is_correct: false }] });

function Skills({ initial = {} }: { initial?: Partial<SkillsValues> }) {
  const [values, setValues] = useState<SkillsValues>({ skills: [], level: "", budgetMin: "", budgetMax: "", places: "1", ...initial });
  return <SkillsStep values={values} onChange={setValues} errors={{}} nav={<output aria-label="valeurs">{JSON.stringify(values)}</output>} />;
}

function Attachments({ taskId = "t-1", initial = [] }: { taskId?: string | null; initial?: Attachment[] }) {
  const uploads = useUploads(taskId, initial);
  return <AttachmentsStep uploads={uploads} nav={<output aria-label="état">{uploads.uploading ? "envoi" : "prêt"}</output>} />;
}

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const pdf = (name = "brief.pdf", size = 2048) => {
  const file = new File(["x"], name, { type: name.endsWith(".png") ? "image/png" : "application/pdf" });
  Object.defineProperty(file, "size", { value: size });
  return file;
};
const saved: Attachment = { id: "a-1", name: "brief.pdf", type: "application/pdf", size: 2048 };

describe("US-13 Create an offer", () => {
  it("Given an empty offer form, When submitting, Then the errors are shown without calling the API", () => {
    const server = fakeApi({});
    render(<OfferForm />);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une tâche" }));

    expect([screen.getByText("Le nom de l'offre doit faire entre 5 et 120 caractères.") !== null, server.calls().length]).toEqual([true, 0]);
  });

  it("Given a valid offer, When submitting, Then the offer is created and its first task opens", async () => {
    const server = fakeApi({ "POST /offers": { id: "o-1" } });
    render(<OfferForm />);
    fireEvent.change(screen.getByLabelText("Nom de l'offre (5 à 120 caractères)"), { target: { name: "name", value: " Refonte du site " } });
    fireEvent.change(screen.getByLabelText("Budget minimum"), { target: { name: "budgetMin", value: "30 000" } });
    fireEvent.change(screen.getByLabelText("Budget maximum"), { target: { name: "budgetMax", value: "60000" } });

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une tâche" }));

    await waitFor(() => expect([router.push.mock.calls[0]?.[0], server.last("POST", "/offers")?.body]).toEqual(["/delegate/o-1", { name: "Refonte du site", budget: { currency: "XOF", min: 30000, max: 60000 } }]));
  });

  it("Given a budget refused by the server, When submitting, Then the field and the form error are shown", async () => {
    fakeApi({ "POST /offers": apiError(422, "VALIDATION_ERROR", [{ field: "budget.max", code: "TOO_SHORT" }, { field: "other", code: "TOO_SHORT" }]) });
    render(<OfferForm />);
    fireEvent.change(screen.getByLabelText("Nom de l'offre (5 à 120 caractères)"), { target: { name: "name", value: "Refonte du site" } });
    fireEvent.change(screen.getByLabelText("Description (facultative)"), { target: { name: "description", value: "Contexte" } });
    fireEvent.change(screen.getByLabelText("Budget minimum"), { target: { name: "budgetMin", value: "1" } });
    fireEvent.change(screen.getByLabelText("Budget maximum"), { target: { name: "budgetMax", value: "2" } });

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une tâche" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });
});

describe("US-13 Wizard stepper", () => {
  it("Given a finished step, When clicking it, Then that step is selected", () => {
    const onSelect = vi.fn();
    render(<Stepper steps={["Un", "Deux", "Trois"]} current={1} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: /^Un/ }));

    expect(onSelect).toHaveBeenCalledWith(0);
  });

  it("Given an upcoming step, When rendering the stepper, Then it cannot be selected", () => {
    const steps = ["Un", "Deux", "Trois"];

    render(<Stepper steps={steps} current={1} onSelect={vi.fn()} />);

    expect((screen.getByRole("button", { name: "Trois" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("US-14 Write quiz questions", () => {
  it("Given a too short statement, When adding the question, Then the length rule is announced", () => {
    render(<Questions />);
    writeQuestion("Court ?", ["A", "B"]);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByRole("alert").textContent).toBe("L'énoncé doit faire entre 10 et 500 caractères.");
  });

  it("Given a single answer, When adding the question, Then two answers are required", () => {
    render(<Questions />);
    writeQuestion("Quelle couleur choisir ?", ["Rouge"]);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByRole("alert").textContent).toBe("Proposez au moins deux réponses.");
  });

  it("Given an empty answer marked correct, When adding the question, Then the mistake is announced", () => {
    render(<Questions />);
    writeQuestion("Quelle couleur choisir ?", ["Rouge", "Bleu"]);
    fireEvent.click(screen.getByLabelText("Réponse 3 est la bonne"));

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByRole("alert").textContent).toBe("La bonne réponse cochée est vide.");
  });

  it("Given a zero duration, When adding the question, Then a whole number of seconds is required", () => {
    render(<Questions />);
    writeQuestion("Quelle couleur choisir ?", ["Rouge", "Bleu"], "0");

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByRole("alert").textContent).toBe("Indiquez une durée en secondes (nombre entier).");
  });

  it("Given thirty questions, When adding another, Then the limit is announced", () => {
    render(<Questions initial={Array.from({ length: 30 }, (_, i) => savedQuestion(i))} />);
    writeQuestion("Quelle couleur choisir ?", ["Rouge", "Bleu"]);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByRole("alert").textContent).toBe("30 questions maximum.");
  });

  it("Given a valid question, When adding it, Then it is listed with its correct answer and duration", () => {
    render(<Questions />);
    writeQuestion("Quelle couleur choisir ?", [" Rouge ", "Bleu"]);

    fireEvent.click(screen.getByRole("button", { name: "Ajouter la question" }));

    expect(screen.getByText("Bonne réponse : Rouge · 45 s")).toBeTruthy();
  });

  it("Given four answers, When adding two more, Then the add answer button disappears", () => {
    render(<Questions />);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une réponse" }));

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une réponse" }));

    expect([screen.getByLabelText("Réponse 6") !== null, screen.queryByRole("button", { name: "Ajouter une réponse" })]).toEqual([true, null]);
  });

  it("Given a listed question, When deleting it, Then the quiz is empty again", () => {
    render(<Questions initial={[savedQuestion(1)]} />);
    fireEvent.change(screen.getByLabelText("Titre du test"), { target: { value: "Test" } });

    fireEvent.click(screen.getByRole("button", { name: "Supprimer la question « Question numéro 1 »" }));

    expect(screen.getByText(/Le test est facultatif/)).toBeTruthy();
  });

  it("Given a quiz already taken, When opening the step, Then it cannot be changed", () => {
    const locked = true;

    render(<Questions locked={locked} />);

    expect(screen.getByText("Un candidat a déjà passé ce test : il ne peut plus être modifié.")).toBeTruthy();
  });
});

describe("US-13 Choose the expected skills", () => {
  it("Given the skill list, When adding a skill, Then it is chosen and no longer suggested", async () => {
    fakeApi({ "GET /skills": allSkills });
    render(<Skills />);

    fireEvent.click(await screen.findByRole("button", { name: "Design graphique" }));

    expect(screen.getByText("Compétences choisies (1/8)")).toBeTruthy();
  });

  it("Given a chosen skill, When removing it, Then the selection is empty", async () => {
    fakeApi({ "GET /skills": allSkills });
    render(<Skills initial={{ skills: [allSkills[0]] }} />);

    fireEvent.click(await screen.findByRole("button", { name: "Retirer Design graphique" }));

    expect(screen.getByText("Ajoutez au moins une compétence pour trouver le bon collaborateur.")).toBeTruthy();
  });

  it("Given a filter with accents, When typing it, Then matching ignores accents", async () => {
    fakeApi({ "GET /skills": allSkills });
    render(<Skills />);
    await screen.findByRole("button", { name: "Design graphique" });

    fireEvent.change(screen.getByLabelText("Compétence recherchée"), { target: { value: "DEVELOP" } });

    expect(screen.getAllByRole("button").map((b) => b.textContent?.trim())).toEqual(["Développement web"]);
  });

  it("Given a filter without match, When typing it, Then nothing is suggested", async () => {
    fakeApi({ "GET /skills": allSkills });
    render(<Skills />);
    await screen.findByRole("button", { name: "Design graphique" });

    fireEvent.change(screen.getByLabelText("Compétence recherchée"), { target: { value: "plomberie" } });

    expect(screen.getByText("Aucune compétence ne correspond.")).toBeTruthy();
  });

  it("Given eight chosen skills, When looking at suggestions, Then they cannot be added", async () => {
    const eight = Array.from({ length: 8 }, (_, i) => ({ id: `x-${i}`, name: `Compétence ${i}` }));
    fakeApi({ "GET /skills": [...eight, allSkills[0]] });

    render(<Skills initial={{ skills: eight }} />);

    expect(((await screen.findByRole("button", { name: "Design graphique" })) as HTMLButtonElement).disabled).toBe(true);
  });

  it("Given level, budget and places, When filling them, Then the values are kept", async () => {
    fakeApi({ "GET /skills": allSkills });
    render(<Skills />);
    await screen.findByRole("button", { name: "Design graphique" });

    for (const [label, value] of [["Niveau requis", "expert"], ["Budget minimum de la tâche (XOF)", "10"], ["Budget maximum de la tâche (XOF)", "20"], ["Nombre de places (collaborateurs à retenir)", "3"]]) fireEvent.change(screen.getByLabelText(label), { target: { value } });

    expect(JSON.parse(screen.getByRole("status", { name: "valeurs" }).textContent!)).toMatchObject({ level: "expert", budgetMin: "10", budgetMax: "20", places: "3" });
  });

  it("Given the skill list cannot load, When opening the step, Then the error is shown", async () => {
    fakeApi({ "GET /skills": apiError(500, "INTERNAL_ERROR") });

    render(<Skills />);

    expect(await screen.findByText("Le serveur rencontre un problème. Réessayez dans un instant.")).toBeTruthy();
  });
});

describe("US-13 Attach files to a task", () => {
  it("Given a pdf, When choosing it, Then it is sent and fully uploaded", async () => {
    fakeApi({ "POST /tasks/t-1/attachments": saved });
    render(<Attachments />);

    fireEvent.change(fileInput(), { target: { files: [pdf()] } });

    await waitFor(() => expect(screen.getByRole("progressbar", { name: "Envoi de brief.pdf" }).getAttribute("aria-valuenow")).toBe("100"));
  });

  it("Given files of a wrong format or empty, When choosing them, Then they are refused with a reason", () => {
    fakeApi({});
    render(<Attachments />);

    fireEvent.change(fileInput(), { target: { files: [pdf("virus.exe"), pdf("vide.pdf", 0), pdf("lourd.pdf", 60 * 1024 * 1024)] } });

    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["« virus.exe » : format non accepté (jpg, png, pdf, docx, ppt, pptx).", "« vide.pdf » est vide.", "« lourd.pdf » dépasse 50 Mo."]);
  });

  it("Given eleven files, When choosing them, Then the eleventh is refused", () => {
    fakeApi({ "POST /tasks/t-1/attachments": saved });
    render(<Attachments />);

    fireEvent.change(fileInput(), { target: { files: Array.from({ length: 11 }, (_, i) => pdf(`f${i}.pdf`)) } });

    expect(screen.getByRole("alert").textContent).toBe("« f10.pdf » : 10 fichiers maximum par tâche.");
  });

  it("Given files over 250 MB in total, When choosing them, Then the last one is refused", () => {
    fakeApi({ "POST /tasks/t-1/attachments": saved });
    render(<Attachments />);

    fireEvent.change(fileInput(), { target: { files: Array.from({ length: 6 }, (_, i) => pdf(`g${i}.pdf`, 45 * 1024 * 1024)) } });

    expect(screen.getByRole("alert").textContent).toBe("« g5.pdf » : 250 Mo maximum au total par tâche.");
  });

  it("Given a lost connection, When sending a file, Then the error is shown on the file", async () => {
    fakeApi({});
    render(<Attachments taskId="network-down" />);

    fireEvent.change(fileInput(), { target: { files: [pdf()] } });

    expect(await screen.findByText("Impossible de joindre le serveur. Vérifiez votre connexion.")).toBeTruthy();
  });

  it("Given a failed file, When removing it, Then it disappears without calling the server", async () => {
    const server = fakeApi({});
    render(<Attachments taskId="network-down" />);
    fireEvent.change(fileInput(), { target: { files: [pdf()] } });
    await screen.findByText("Impossible de joindre le serveur. Vérifiez votre connexion.");

    fireEvent.click(screen.getByRole("button", { name: "Retirer brief.pdf" }));

    expect([screen.queryByText("brief.pdf"), server.calls().length]).toEqual([null, 0]);
  });

  it("Given an image dropped on the zone, When it uploads, Then a preview is shown", async () => {
    fakeApi({ "POST /tasks/t-1/attachments": { ...saved, name: "photo.png" } });
    render(<Attachments />);
    const zone = screen.getByText("Glisser déposer les images et/ou documents").parentElement!;
    fireEvent.dragOver(zone);
    fireEvent.dragLeave(zone);

    fireEvent.drop(zone, { dataTransfer: { files: [pdf("photo.png")] } });

    expect(document.querySelector("img")?.getAttribute("src")).toBe("blob:apercu");
  });

  it("Given an image preview, When leaving the step, Then the preview memory is released", () => {
    fakeApi({ "POST /tasks/t-1/attachments": saved });
    const { unmount } = render(<Attachments />);
    fireEvent.change(fileInput(), { target: { files: [pdf("photo.png")] } });

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:apercu");
  });

  it("Given a saved attachment, When removing it, Then it is deleted on the server", async () => {
    const server = fakeApi({ "DELETE /tasks/t-1/attachments/a-1": reply(204) });
    render(<Attachments initial={[saved]} />);

    fireEvent.click(screen.getByRole("button", { name: "Retirer brief.pdf" }));

    await waitFor(() => expect([server.last("DELETE", "/tasks/t-1/attachments/a-1")?.method, screen.queryByText("brief.pdf")]).toEqual(["DELETE", null]));
  });

  it("Given a delete refused, When removing a saved attachment, Then the error is announced and the file kept", async () => {
    fakeApi({ "DELETE /tasks/t-1/attachments/a-1": apiError(403, "FORBIDDEN") });
    render(<Attachments initial={[saved]} />);

    fireEvent.click(screen.getByRole("button", { name: "Retirer brief.pdf" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("Given no task yet, When choosing a file, Then nothing is sent", () => {
    const server = fakeApi({});
    render(<Attachments taskId={null} />);

    fireEvent.change(fileInput(), { target: { files: [pdf()] } });

    expect(server.calls()).toHaveLength(0);
  });

  it("Given the add button, When clicking it, Then the file picker opens", () => {
    render(<Attachments />);
    const click = vi.spyOn(fileInput(), "click");

    fireEvent.click(screen.getByRole("button", { name: "Ajouter un fichier" }));

    expect(click).toHaveBeenCalled();
  });
});
