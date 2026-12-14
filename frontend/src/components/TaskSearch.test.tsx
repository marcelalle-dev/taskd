import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { collaborator, delegator, openTask, page, skills } from "../../test/fixtures";
import { sessionAs } from "../../test/session";
import { TaskSearch } from "./TaskSearch";

const summary = { ...openTask, already_applied: false };

describe("US-13 Search open tasks", () => {
  it("Given a visitor, When opening the search, Then an invitation to sign in is shown", async () => {
    await sessionAs(null);

    render(<TaskSearch />);

    expect(screen.getByRole("link", { name: "Se connecter" }).getAttribute("href")).toBe("/login?redirect=/tasks");
  });

  it("Given a collaborator, When opening the search, Then open tasks can be applied to", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks": page([summary]), "GET /skills": skills });

    render(<TaskSearch />);

    expect((await screen.findByRole("link", { name: "Voir et postuler" })).getAttribute("href")).toBe("/tasks/t-1");
  });

  it("Given a delegator, When opening the search, Then tasks are only viewable", async () => {
    await sessionAs(delegator);
    fakeApi({ "GET /open-tasks": page([summary]), "GET /skills": skills });

    render(<TaskSearch />);

    expect(await screen.findByRole("link", { name: "Voir" })).toBeTruthy();
  });

  it("Given a task already applied to, When listing, Then it is marked as sent", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks": page([{ ...summary, already_applied: true }]), "GET /skills": skills });

    render(<TaskSearch />);

    expect(await screen.findByText("Candidature envoyée")).toBeTruthy();
  });

  it("Given no matching task, When listing, Then an empty message is shown", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks": page([]), "GET /skills": skills });

    render(<TaskSearch />);

    expect(await screen.findByText("Aucune tâche ne correspond à votre recherche.")).toBeTruthy();
  });

  it("Given a server failure, When listing, Then the error is shown", async () => {
    await sessionAs(collaborator);
    fakeApi({ "GET /open-tasks": apiError(500, "INTERNAL_ERROR"), "GET /skills": skills });

    render(<TaskSearch />);

    expect(await screen.findByText("Le serveur rencontre un problème. Réessayez dans un instant.")).toBeTruthy();
  });

  it("Given a typed search, When the typing pauses, Then the search text is sent", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks": page([summary]), "GET /skills": skills });
    render(<TaskSearch />);

    fireEvent.change(screen.getByLabelText("Rechercher une tâche"), { target: { value: " maquette " } });

    await waitFor(() => expect(server.last("GET", "/open-tasks")?.query.get("q")).toBe("maquette"));
  });

  it("Given a skill filter, When choosing it, Then the skill is sent and can be removed", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks": page([summary]), "GET /skills": skills });
    render(<TaskSearch />);
    await screen.findByRole("option", { name: "Design graphique" });

    fireEvent.change(screen.getByLabelText("Compétence :"), { target: { value: "s-1" } });

    await waitFor(() => expect(server.last("GET", "/open-tasks")?.query.get("skill_ids")).toBe("s-1"));
  });

  it("Given an active skill filter, When removing it, Then all tasks are searched again", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks": page([summary]), "GET /skills": skills });
    render(<TaskSearch />);
    await screen.findByRole("option", { name: "Design graphique" });
    fireEvent.change(screen.getByLabelText("Compétence :"), { target: { value: "s-1" } });

    fireEvent.click(await screen.findByRole("button", { name: "Retirer le filtre Design graphique" }));

    await waitFor(() => expect(server.last("GET", "/open-tasks")?.query.has("skill_ids")).toBe(false));
  });

  it("Given several pages of tasks, When going to the next page, Then page two is asked", async () => {
    await sessionAs(collaborator);
    const server = fakeApi({ "GET /open-tasks": page([summary], { total: 25, has_more: true }), "GET /skills": skills });
    render(<TaskSearch />);

    fireEvent.click(await screen.findByRole("button", { name: "Suivante" }));

    await waitFor(() => expect(server.last("GET", "/open-tasks")?.query.get("page")).toBe("2"));
  });
});
