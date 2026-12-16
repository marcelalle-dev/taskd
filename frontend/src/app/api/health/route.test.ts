import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("TECH-01 Site health check", () => {
  it("Given a running site, When the deployment asks its health, Then it answers ok", async () => {
    const request = GET;

    const response = await request();

    expect([response.status, await response.json()]).toEqual([200, { status: "ok" }]);
  });
});
