import { describe, expect, it } from "vitest";
import { parseAmount, validateAttachment, validateBudget, validateLogin, validateOffer, validateTask } from "./validation";

describe("US-05 Login form validation", () => {
  it("Given empty fields, When validating the login, Then both fields are required", () => {
    const values = { identifier: " ", password: "" };

    const errors = validateLogin(values);

    expect(Object.keys(errors)).toEqual(["identifier", "password"]);
  });

  it("Given filled fields, When validating the login, Then there is no error", () => {
    const values = { identifier: "ada@example.com", password: "secret" };

    const errors = validateLogin(values);

    expect(errors).toEqual({});
  });
});

describe("US-13 Offer and task form validation", () => {
  it("Given amounts with spaces, When parsing them, Then whole numbers are read", () => {
    const texts = ["30 000", "12a", ""];

    const values = texts.map(parseAmount);

    expect(values).toEqual([30000, Number.NaN, Number.NaN]);
  });

  it("Given a maximum equal to the minimum, When validating the budget, Then the maximum is refused", () => {
    const min = "1000";

    const errors = validateBudget(min, "1000");

    expect(errors).toEqual({ max: "Le maximum doit être strictement supérieur au minimum." });
  });

  it("Given missing amounts, When validating the budget, Then both bounds are required", () => {
    const min = "";

    const errors = validateBudget(min, "0");

    expect(Object.keys(errors)).toEqual(["min", "max"]);
  });

  it("Given a short name and no budget, When validating the offer, Then every field is reported", () => {
    const values = { name: "Abc", description: "", budgetMin: "", budgetMax: "" };

    const errors = validateOffer(values);

    expect(Object.keys(errors)).toEqual(["name", "budgetMin", "budgetMax"]);
  });

  it("Given a valid offer, When validating it, Then there is no error", () => {
    const values = { name: "Refonte du site", description: "", budgetMin: "1000", budgetMax: "2000" };

    const errors = validateOffer(values);

    expect(errors).toEqual({});
  });

  it("Given a short task and no deadline, When validating it, Then every field is reported", () => {
    const values = { name: "Abc", description: "Trop court", deadline: "" };

    const errors = validateTask(values, "2026-12-15");

    expect(Object.keys(errors)).toEqual(["name", "description", "deadline"]);
  });

  it("Given a deadline today, When validating the task, Then the deadline must be tomorrow at the earliest", () => {
    const values = { name: "Maquette accueil", description: "Une description suffisamment longue pour passer.", deadline: "2026-12-14" };

    const errors = validateTask(values, "2026-12-15");

    expect(errors).toEqual({ deadline: "La date limite doit être au plus tôt demain." });
  });

  it("Given files, When validating attachments, Then type, size and emptiness are checked", () => {
    const files = [
      { name: "brief.PDF", size: 10 },
      { name: "virus.exe", size: 10 },
      { name: "film.png", size: 60 * 1024 * 1024 },
      { name: "vide.docx", size: 0 },
    ];

    const results = files.map(validateAttachment);

    expect(results).toEqual([null, "« virus.exe » : format non accepté (jpg, png, pdf, docx, ppt, pptx).", "« film.png » dépasse 50 Mo.", "« vide.docx » est vide."]);
  });
});
