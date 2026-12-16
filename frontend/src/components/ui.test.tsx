import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthShell } from "./AuthShell";
import { Button, ButtonLink } from "./Button";
import { Logo } from "./Logo";
import { InfoModal, MedalIllustration, Modal, QuizIllustration, SuccessIllustration } from "./Modal";
import { Pagination } from "./Pagination";
import { SelectField } from "./SelectField";
import { TextAreaField } from "./TextAreaField";
import { TextField } from "./TextField";

describe("TECH-06 Shared form fields", () => {
  it("Given a field with an error, When rendering it, Then the input points to the error message", () => {
    const props = { label: "Email", name: "email", error: "Format invalide." };

    render(<TextField {...props} />);

    expect(screen.getByLabelText("Email").getAttribute("aria-describedby")).toBe("email-error");
  });

  it("Given a field without error, When rendering it, Then it is not marked invalid", () => {
    const props = { label: "Nom", name: "name" };

    render(<TextField {...props} />);

    expect(screen.getByLabelText("Nom").getAttribute("aria-invalid")).toBeNull();
  });

  it("Given a text area with an error, When rendering it, Then the error is shown", () => {
    const props = { label: "Description", name: "description", error: "Trop court." };

    render(<TextAreaField {...props} />);

    expect(screen.getByText("Trop court.").id).toBe("description-error");
  });

  it("Given a text area without error, When rendering it, Then it is not marked invalid", () => {
    const props = { label: "Description", name: "description" };

    render(<TextAreaField {...props} />);

    expect(screen.getByLabelText("Description").getAttribute("aria-invalid")).toBeNull();
  });

  it("Given a select with a placeholder and an error, When rendering it, Then the empty choice comes first", () => {
    const props = { label: "Niveau", name: "level", placeholder: "Choisir…", error: "Obligatoire.", options: [{ value: "expert", label: "Expert" }] };

    render(<SelectField {...props} />);

    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Choisir…", "Expert"]);
  });

  it("Given a select without placeholder, When rendering it, Then only the options are listed", () => {
    const props = { label: "Niveau", name: "level", options: [{ value: "expert", label: "Expert" }] };

    render(<SelectField {...props} />);

    expect(screen.getAllByRole("option")).toHaveLength(1);
  });
});

describe("TECH-06 Buttons and layout", () => {
  it("Given a small full width secondary button, When rendering it, Then all style classes are applied", () => {
    const props = { variant: "secondary" as const, size: "sm" as const, fullWidth: true, className: "extra" };

    render(<Button {...props}>Valider</Button>);

    expect(screen.getByRole("button").className.split(" ")).toEqual(expect.arrayContaining(["secondary", "small", "fullWidth", "extra"]));
  });

  it("Given a button link, When rendering it, Then it is a link with button styles", () => {
    const href = "/register";

    render(<ButtonLink href={href}>{"S'inscrire"}</ButtonLink>);

    expect(screen.getByRole("link").getAttribute("href")).toBe(href);
  });

  it("Given the light logo, When rendering it, Then the white image is used", () => {
    const light = true;

    render(<Logo light={light} />);

    expect(screen.getByAltText("TaskD").getAttribute("src")).toBe("/logo/taskd-blanc.png");
  });

  it("Given the default logo, When rendering it, Then it links to the home page", () => {
    const props = {};

    render(<Logo {...props} />);

    expect(screen.getByRole("link").getAttribute("href")).toBe("/");
  });

  it("Given an auth page, When rendering the shell, Then title, image and form are shown", () => {
    const props = { title: "Connexion", subtitle: "Bon retour", imageSrc: "/a.png", imageAlt: "Illustration" };

    render(<AuthShell {...props}><form aria-label="formulaire" /></AuthShell>);

    expect(screen.getByRole("heading", { name: "Connexion" })).toBeTruthy();
  });
});

describe("TECH-06 Pagination", () => {
  it("Given a single page, When rendering, Then nothing is shown", () => {
    const data = { page: 1, page_size: 10, total: 5, has_more: false };

    const { container } = render(<Pagination data={data} onChange={vi.fn()} />);

    expect(container.innerHTML).toBe("");
  });

  it("Given an invalid page size, When rendering, Then nothing is shown", () => {
    const data = { page: 1, page_size: 0, total: 5, has_more: false };

    const { container } = render(<Pagination data={data} onChange={vi.fn()} />);

    expect(container.innerHTML).toBe("");
  });

  it("Given the second of three pages, When clicking next, Then the third page is asked", () => {
    const onChange = vi.fn();
    render(<Pagination data={{ page: 2, page_size: 10, total: 25, has_more: true }} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Suivante" }));

    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("Given the second of three pages, When clicking previous, Then the first page is asked", () => {
    const onChange = vi.fn();
    render(<Pagination data={{ page: 2, page_size: 10, total: 25, has_more: true }} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Précédente" }));

    expect(onChange).toHaveBeenCalledWith(1);
  });
});

describe("TECH-06 Modal dialogs", () => {
  it("Given an open information modal, When rendering it, Then its title names the dialog", () => {
    const props = { open: true, onClose: vi.fn(), illustration: <MedalIllustration />, title: "Bravo", text: "Terminé" };

    render(<InfoModal {...props}><button>OK</button></InfoModal>);

    expect(screen.getByRole("dialog", { name: "Bravo" })).toBeTruthy();
  });

  it("Given an open modal, When pressing Escape, Then it asks to close", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose}><p>Contenu</p></Modal>);

    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Given an open modal, When clicking the backdrop, Then it asks to close", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose}><p>Contenu</p></Modal>);

    fireEvent.click(screen.getByRole("dialog"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Given an open modal, When clicking inside its card, Then it stays open", () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose}><p>Contenu</p></Modal>);

    fireEvent.click(screen.getByText("Contenu"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("Given an open modal, When it is closed by its parent, Then the dialog is no longer open", () => {
    const { rerender } = render(<Modal open onClose={vi.fn()}><p>Contenu</p></Modal>);

    rerender(<Modal open={false} onClose={vi.fn()}><p>Contenu</p></Modal>);

    expect(screen.getByRole("dialog", { hidden: true }).hasAttribute("open")).toBe(false);
  });

  it("Given the illustrations, When rendering them, Then each draws an image", () => {
    const illustrations = [<QuizIllustration key="q" />, <SuccessIllustration key="s" />];

    const { container } = render(<div>{illustrations}</div>);

    expect(container.querySelectorAll("img, svg")).toHaveLength(2);
  });
});
