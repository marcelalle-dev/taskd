import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apiError, fakeApi } from "../../test/fake-api";
import { QuizRunner } from "./QuizRunner";

const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString();
const question = (index: number, expires = inSeconds(90)) => ({
  completed: false,
  current_index: index,
  questions_count: 2,
  expires_at: expires,
  question: { id: `q-${index}`, position: index, statement: `Question ${index} ?`, options: [{ id: "o-a", label: "A" }, { id: "o-b", label: "B" }] },
  result: null,
});
const finished = { completed: true, current_index: 2, questions_count: 2, expires_at: inSeconds(0), question: null, result: { score: 50, threshold: 60 } };

describe("US-23 Take a quiz", () => {
  it("Given an opened attempt, When the first question loads, Then the remaining time is shown", async () => {
    fakeApi({ "GET /quiz-attempts/qa/current-question": question(1) });

    render(<QuizRunner attemptId="qa" />);

    expect((await screen.findByText(/Temps restant/)).textContent).toMatch(/Temps restant : 1:(29|30)/);
  });

  it("Given a chosen option, When validating, Then the answer is sent and the next question shown", async () => {
    const server = fakeApi({ "GET /quiz-attempts/qa/current-question": question(1), "POST /quiz-attempts/qa/answers": question(2) });
    render(<QuizRunner attemptId="qa" />);
    fireEvent.click(await screen.findByLabelText("B"));

    fireEvent.click(screen.getByRole("button", { name: "Question suivante" }));

    await waitFor(() => expect([screen.queryByText("Question 2 ?") !== null, server.last("POST", "/quiz-attempts/qa/answers")?.body]).toEqual([true, { question_id: "q-1", option_id: "o-b" }]));
  });

  it("Given the last question, When validating, Then the score and threshold are shown", async () => {
    fakeApi({ "GET /quiz-attempts/qa/current-question": question(2), "POST /quiz-attempts/qa/answers": finished });
    render(<QuizRunner attemptId="qa" />);
    fireEvent.click(await screen.findByLabelText("A"));

    fireEvent.click(screen.getByRole("button", { name: "Terminer" }));

    expect((await screen.findByText(/Votre score/)).textContent).toBe("Votre score : 50 % (seuil indicatif : 60 %)");
  });

  it("Given a finished attempt without result, When opening it, Then the answers are said to be saved", async () => {
    fakeApi({ "GET /quiz-attempts/qa/current-question": { ...finished, result: null } });

    render(<QuizRunner attemptId="qa" />);

    expect(await screen.findByText("Vos réponses ont été enregistrées.")).toBeTruthy();
  });

  it("Given a time that ran out, When answering anyway, Then the refusal is announced", async () => {
    fakeApi({ "GET /quiz-attempts/qa/current-question": question(1), "POST /quiz-attempts/qa/answers": apiError(409, "QUESTION_NOT_CURRENT") });
    render(<QuizRunner attemptId="qa" />);
    fireEvent.click(await screen.findByLabelText("A"));

    fireEvent.click(screen.getByRole("button", { name: "Question suivante" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Cette action n'est pas possible dans l'état actuel.");
  });

  it("Given a question whose time is over, When the clock ticks, Then the state is asked again", async () => {
    let calls = 0;
    fakeApi({ "GET /quiz-attempts/qa/current-question": () => (++calls === 1 ? question(1, inSeconds(-1)) : question(2)) });
    render(<QuizRunner attemptId="qa" />);

    const next = await screen.findByText("Question 2 ?", {}, { timeout: 3000 });

    expect(next).toBeTruthy();
  });

  it("Given an attempt of someone else, When opening it, Then the error is shown", async () => {
    fakeApi({ "GET /quiz-attempts/qa/current-question": apiError(404, "NOT_FOUND") });

    render(<QuizRunner attemptId="qa" />);

    expect(await screen.findByText("Élément introuvable.")).toBeTruthy();
  });
});
