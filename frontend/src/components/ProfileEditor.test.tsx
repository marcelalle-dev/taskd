import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi, reply } from "../../test/fake-api";
import { collaborator, skills } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { ProfileEditor } from "./ProfileEditor";

const cv = { function: "Designer", biography: "Je dessine.", experiences: [{ id: "e-1", name: "Agence X", start_date: "2023-01", end_date: null }], skills: [{ skill_id: "s-1" }] };
const jobs = [{ id: "j-1", title: "Designer UI", rank: 1 }, { id: "j-2", title: "Illustratrice", rank: 2 }];
const routes = (extra: Record<string, unknown> = {}) =>
  fakeApi({ "GET /me/job-profiles": jobs, "GET /me/cv": cv, "GET /skills": skills, "PUT /me/cv": cv, "GET /me": collaborator, ...extra });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Enregistrer le CV" }));

describe("US-08 Edit my profile", () => {
  it("Given an incomplete profile, When opening it, Then the collaborator is told to complete the CV", async () => {
    await sessionAs({ ...collaborator, profile_completed: false });
    routes({ "GET /me/cv": {} });

    render(<ProfileEditor />);

    expect(await screen.findByText("Profil incomplet : complétez votre CV pour pouvoir postuler.")).toBeTruthy();
  });

  it("Given a too short job title, When adding it, Then the length rule is shown", async () => {
    await sessionAs(collaborator);
    routes();
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText("Nouveau profil métier"), { target: { value: "UI" } });

    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(screen.getByText("Le titre doit faire entre 3 et 80 caractères.")).toBeTruthy();
  });

  it("Given a valid job title, When adding it, Then it is sent and the profile reloaded", async () => {
    const server = routes({ "POST /me/job-profiles": { id: "j-3", title: "Monteuse", rank: 3 } });
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText("Nouveau profil métier"), { target: { value: " Monteuse " } });

    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    await waitFor(() => expect([server.last("POST", "/me/job-profiles")?.body, server.calls().filter((c) => c.path === "/me/cv").length]).toEqual([{ title: "Monteuse" }, 2]));
  });

  it("Given a job title refused by the server, When adding it, Then the error is shown", async () => {
    routes({ "POST /me/job-profiles": apiError(422, "VALIDATION_ERROR") });
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText("Nouveau profil métier"), { target: { value: "Monteuse" } });

    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(await screen.findByText("Certains champs sont invalides. Vérifiez le formulaire.")).toBeTruthy();
  });

  it("Given five job profiles, When opening the profile, Then no more can be added", async () => {
    routes({ "GET /me/job-profiles": Array.from({ length: 5 }, (_, i) => ({ id: `j-${i}`, title: `Métier ${i}`, rank: i + 1 })) });

    render(<ProfileEditor />);

    expect(await screen.findByText("Profils métier (5/5)") && screen.queryByLabelText("Nouveau profil métier")).toBeNull();
  });

  it("Given a job profile, When deleting it, Then the deletion is sent", async () => {
    const server = routes({ "DELETE /me/job-profiles/j-2": reply(204) });
    render(<ProfileEditor />);

    fireEvent.click(await screen.findByRole("button", { name: "Supprimer Illustratrice" }));

    await waitFor(() => expect(server.last("DELETE", "/me/job-profiles/j-2")).toBeDefined());
  });

  it("Given a deletion refused, When deleting a job profile, Then the error is shown", async () => {
    routes({ "DELETE /me/job-profiles/j-2": apiError(404, "NOT_FOUND") });
    render(<ProfileEditor />);

    fireEvent.click(await screen.findByRole("button", { name: "Supprimer Illustratrice" }));

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });

  it("Given an empty function, When saving the CV, Then the function is required", async () => {
    routes();
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText("Fonction"), { target: { value: " " } });

    save();

    expect(screen.getByText("Indiquez votre fonction.")).toBeTruthy();
  });

  it("Given an experience without a name, When saving the CV, Then name and dates are required", async () => {
    routes();
    render(<ProfileEditor />);
    fireEvent.change(await screen.findByLabelText("Nom"), { target: { value: " " } });

    save();

    expect(screen.getByText("Chaque expérience a un nom et des dates au format AAAA-MM.")).toBeTruthy();
  });

  it("Given an edited CV, When saving it, Then the trimmed CV is sent and confirmed", async () => {
    const server = routes();
    render(<ProfileEditor />);
    fireEvent.click(await screen.findByRole("button", { name: "Retirer cette expérience" }));
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une expérience" }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Studio Y" } });
    fireEvent.change(screen.getByLabelText("Début (AAAA-MM)"), { target: { value: "2024-02" } });
    fireEvent.change(screen.getByLabelText("Fin (vide = en cours)"), { target: { value: "2024-08" } });
    fireEvent.change(screen.getByLabelText("Biographie (2000 caractères max.)"), { target: { value: " " } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Design graphique" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Développement web" }));

    save();

    await waitFor(() => expect([screen.queryByText("CV enregistré.") !== null, server.last("PUT", "/me/cv")?.body]).toEqual([true, { function: "Designer", experiences: [{ name: "Studio Y", start_date: "2024-02", end_date: "2024-08" }], skills: [{ skill_id: "s-2" }] }]));
  });

  it("Given a CV refused by the server, When saving it, Then the error is shown", async () => {
    routes({ "PUT /me/cv": apiError(422, "VALIDATION_ERROR", [{ field: "biography", code: "TOO_SHORT" }]) });
    render(<ProfileEditor />);
    await screen.findByLabelText("Fonction");

    save();

    expect((await screen.findByRole("status")).textContent).toBe("Certains champs sont invalides. Vérifiez le formulaire.");
  });

  it("Given the profile cannot load, When opening it, Then the error is shown", async () => {
    routes({ "GET /me/cv": apiError(500, "INTERNAL_ERROR") });

    render(<ProfileEditor />);

    expect(await screen.findByText("Le serveur rencontre un problème. Réessayez dans un instant.")).toBeTruthy();
  });
});
