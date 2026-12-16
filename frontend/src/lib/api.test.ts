import { describe, expect, it, vi } from "vitest";
import { apiError, fakeApi, NETWORK_DOWN, reply } from "../../test/fake-api";
import { delegator } from "../../test/fixtures";
import { api, ApiError, setUnauthenticatedHandler } from "./api";

describe("TECH-02 API client", () => {
  it("Given a logged in user, When reading the current user, Then the JSON body is returned", async () => {
    fakeApi({ "GET /me": delegator });

    const user = await api.me();

    expect(user).toEqual(delegator);
  });

  it("Given query values, When listing open tasks, Then empty values are dropped and lists are joined", async () => {
    const server = fakeApi({ "GET /open-tasks": { items: [] } });

    await api.listOpenTasks({ q: "", skill_ids: ["a", "b"], page: 2 });

    expect(server.last("GET", "/open-tasks")?.query.toString()).toBe("skill_ids=a%2Cb&page=2");
  });

  it("Given an empty skill list, When listing open tasks, Then no query string is sent", async () => {
    const server = fakeApi({ "GET /open-tasks": { items: [] } });

    await api.listOpenTasks({ skill_ids: [], q: undefined });

    expect(server.last("GET", "/open-tasks")?.query.toString()).toBe("");
  });

  it("Given a no content answer, When logging out, Then nothing is returned", async () => {
    fakeApi({ "POST /auth/logout": reply(204) });

    const result = await api.logout();

    expect(result).toBeUndefined();
  });

  it("Given an empty success body, When answering, Then nothing is returned", async () => {
    fakeApi({ "POST /applications/x/accept": reply(200) });

    const result = await api.acceptApplication("x", 10);

    expect(result).toBeUndefined();
  });

  it("Given a validation error, When creating an offer, Then an ApiError carries the code and details", async () => {
    fakeApi({ "POST /offers": apiError(422, "VALIDATION_ERROR", [{ field: "name", code: "TOO_SHORT" }]) });

    const error = await api.createOffer({ name: "a", budget: { currency: "XOF", min: 1, max: 2 } }).catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 422, code: "VALIDATION_ERROR", details: [{ field: "name", code: "TOO_SHORT" }] });
  });

  it("Given a locked account, When logging in, Then the wait time comes from Retry-After", async () => {
    fakeApi({ "POST /auth/login": reply(429, { error: { code: "ACCOUNT_LOCKED" } }, { "Retry-After": "120" }) });

    const error = (await api.login("ada", "x").catch((e: unknown) => e)) as ApiError;

    expect(error.retryAfter).toBe(120);
  });

  it("Given a body that is not JSON, When an error occurs, Then a generic code is used", async () => {
    fakeApi({ "GET /skills": reply(502, "Bad gateway") });
    vi.mocked(fetch).mockResolvedValueOnce(new Response("<html>", { status: 502 }));

    const error = (await api.listSkills().catch((e: unknown) => e)) as ApiError;

    expect(error.code).toBe("UNKNOWN_ERROR");
  });

  it("Given an unreachable server, When calling the API, Then a network error is raised", async () => {
    fakeApi({ "GET /me": NETWORK_DOWN });

    const error = (await api.me().catch((e: unknown) => e)) as ApiError;

    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("Given an expired session on a protected route, When calling it, Then the session handler is told", async () => {
    fakeApi({ "GET /me/cv": apiError(401, "UNAUTHENTICATED") });
    const handler = vi.fn();
    setUnauthenticatedHandler(handler);

    await api.getCv().catch(() => undefined);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("Given wrong credentials, When logging in, Then the session handler is not told", async () => {
    fakeApi({ "POST /auth/login": apiError(401, "INVALID_CREDENTIALS") });
    const handler = vi.fn();
    setUnauthenticatedHandler(handler);

    await api.login("ada", "x").catch(() => undefined);

    expect(handler).not.toHaveBeenCalled();
  });

  it("Given every route of the contract, When calling them, Then each reaches its path", async () => {
    const server = fakeApi({});
    const file = new File(["x"], "brief.pdf");
    const calls = [
      api.register({ role: "delegator", last_name: "a", first_name: "b", phone_number: "+22990000000", email: "a@b.c", profession: "x", password: "p", accept_cgu: true }),
      api.setActiveRole("collaborator"), api.listJobProfiles(), api.addJobProfile("t"), api.deleteJobProfile("j"), api.saveCv({ function: "f" }),
      api.getCollaboratorProfile("u", "t"), api.listMyOffers(), api.getOffer("o"), api.updateOffer("o", { name: "n", budget: { currency: "XOF", min: 1, max: 2 } }),
      api.publishOffer("o"), api.createTask("o", { name: "n", description: "d", deadline: "x" }), api.getTask("t"), api.updateTask("t", {}), api.publishTask("t"),
      api.deleteAttachment("t", "a"), api.getAttachmentUrl("a"), api.getQuiz("t"), api.saveQuiz("t", { title: "q", questions: [] }), api.getOpenTask("t"),
      api.apply("t", "m"), api.apply("t"), api.listTaskApplications("t"), api.withdrawApplication("a"), api.rejectApplication("a", "r"), api.rejectApplication("a"),
      api.retestApplication("a"), api.respondToSelection("a", "accept"), api.listMyQuizAttempts(), api.getCurrentQuestion("q"), api.answerQuestion("q", "x", "y"),
      api.uploadAttachment("t", file, () => undefined),
    ];

    await Promise.allSettled(calls);

    expect(server.calls()).toHaveLength(calls.length);
  });

  it("Given an upload in progress, When the server accepts the file, Then progress is reported and the attachment returned", async () => {
    fakeApi({ "POST /tasks/t/attachments": { id: "a", name: "brief.pdf", type: "application/pdf", size: 1 } });
    const progress = vi.fn();

    const attachment = await api.uploadAttachment("t", new File(["x"], "brief.pdf"), progress);

    expect([attachment.id, progress.mock.calls[0][0]]).toEqual(["a", 50]);
  });

  it("Given a refused file type, When uploading, Then the API error code is kept", async () => {
    fakeApi({ "POST /tasks/t/attachments": apiError(415, "FILE_TYPE_NOT_ALLOWED") });

    const error = (await api.uploadAttachment("t", new File(["x"], "a.exe"), () => undefined).catch((e: unknown) => e)) as ApiError;

    expect(error.code).toBe("FILE_TYPE_NOT_ALLOWED");
  });

  it("Given an expired session, When uploading, Then the session handler is told", async () => {
    fakeApi({ "POST /tasks/t/attachments": reply(401, "not json") });
    const handler = vi.fn();
    setUnauthenticatedHandler(handler);

    await api.uploadAttachment("t", new File(["x"], "a.pdf"), () => undefined).catch(() => undefined);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("Given an unreachable server, When uploading, Then a network error is raised", async () => {
    fakeApi({});

    const error = (await api.uploadAttachment("network-down", new File(["x"], "a.pdf"), () => undefined).catch((e: unknown) => e)) as ApiError;

    expect(error.code).toBe("NETWORK_ERROR");
  });
});
