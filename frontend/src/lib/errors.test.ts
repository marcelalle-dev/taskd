import { describe, expect, it } from "vitest";
import { ApiError, errorMessage, fieldErrors, isApiError } from "./errors";

describe("TECH-03 Error messages", () => {
  it("Given a known error code, When building the message, Then the French text of the code is used", () => {
    const error = new ApiError({ status: 401, code: "INVALID_CREDENTIALS" });

    const message = errorMessage(error);

    expect(message).toBe("Identifiant ou mot de passe incorrect.");
  });

  it("Given an unknown code with a known status, When building the message, Then the status message is used", () => {
    const error = new ApiError({ status: 404, code: "SOMETHING_ELSE" });

    const message = errorMessage(error);

    expect(message).toBe("Élément introuvable.");
  });

  it("Given a server error with a reference, When building the message, Then the reference is given for support", () => {
    const error = new ApiError({ status: 503, code: "X", correlationId: "abc-123" });

    const message = errorMessage(error);

    expect(message).toBe("Le serveur rencontre un problème. Réessayez dans un instant. (référence : abc-123)");
  });

  it("Given an unknown client status, When building the message, Then the generic message is used", () => {
    const error = new ApiError({ status: 418, code: "X" });

    const message = errorMessage(error);

    expect(message).toBe("Une erreur inattendue est survenue. Réessayez.");
  });

  it("Given a locked account for ninety seconds, When building the message, Then the wait is rounded up in minutes", () => {
    const error = new ApiError({ status: 429, code: "ACCOUNT_LOCKED", retryAfter: 90 });

    const message = errorMessage(error);

    expect(message).toMatch(/Réessayez dans 2 minutes\.$/);
  });

  it("Given a locked account for thirty seconds, When building the message, Then a single minute is announced", () => {
    const error = new ApiError({ status: 429, code: "ACCOUNT_LOCKED", retryAfter: 30 });

    const message = errorMessage(error);

    expect(message).toMatch(/Réessayez dans 1 minute\.$/);
  });

  it("Given an error that is not from the API, When building the message, Then the generic message is used", () => {
    const error = new Error("boom");

    const message = errorMessage(error);

    expect(message).toBe("Une erreur inattendue est survenue. Réessayez.");
  });

  it("Given field details, When reading field errors, Then each field gets a message", () => {
    const error = new ApiError({ status: 422, code: "VALIDATION_ERROR", details: [{ field: "email", code: "INVALID_FORMAT" }, { field: "name", code: "OTHER" }, { code: "NO_FIELD" }] });

    const errors = fieldErrors(error);

    expect(errors).toEqual({ email: "Format invalide.", name: "Valeur invalide." });
  });

  it("Given an error that is not from the API, When reading field errors, Then there are none", () => {
    const error = "boom";

    const errors = fieldErrors(error);

    expect(errors).toEqual({});
  });

  it("Given an API error, When checking its code, Then the code is recognised", () => {
    const error = new ApiError({ status: 409, code: "ALREADY_APPLIED" });

    const result = isApiError(error, "ALREADY_APPLIED");

    expect(result).toBe(true);
  });
});
