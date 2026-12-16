import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";
import { useApi } from "./useApi";

describe("TECH-02 Data loading hook", () => {
  it("Given a successful load, When rendering, Then the data is exposed", async () => {
    const load = () => Promise.resolve(42);

    const { result } = renderHook(() => useApi(load));

    await waitFor(() => expect(result.current.data).toBe(42));
  });

  it("Given a failing load, When rendering, Then a French message is exposed", async () => {
    const load = () => Promise.reject(new ApiError({ status: 404, code: "NOT_FOUND" }));

    const { result } = renderHook(() => useApi(load));

    await waitFor(() => expect(result.current.error).toBe("Élément introuvable."));
  });

  it("Given loaded data, When reloading, Then the loader runs again", async () => {
    let count = 0;
    const load = () => Promise.resolve(++count);
    const { result } = renderHook(() => useApi(load));
    await waitFor(() => result.current.data === 1);

    act(() => result.current.reload());

    await waitFor(() => expect(result.current.data).toBe(2));
  });

  it("Given a component removed before the answer, When the answer arrives, Then it is ignored", async () => {
    let resolve: (value: number) => void = () => undefined;
    const load = () => new Promise<number>((r) => { resolve = r; });
    const { result, unmount } = renderHook(() => useApi(load));

    unmount();
    resolve(7);

    await waitFor(() => expect(result.current.data).toBeUndefined());
  });
});
