// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const blob = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

import { isStoredFile } from "@/lib/stored-file";
import { readStoredFile, removeStoredFile, saveFile } from "./document-storage";

const NAME = "0b8f2a54-3c1d-4e5f-8a9b-1c2d3e4f5a6b.png";
const BYTES = Uint8Array.from([1, 2, 3]);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("on this computer", () => {
  beforeEach(() => {
    vi.stubEnv("UPLOAD_DIR", ".data/test-storage");
    vi.stubEnv("BLOB_STORE_ID", "");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  });

  it("saves, reads and removes a file without calling the online store", async () => {
    const url = await saveFile(NAME, BYTES, "image/png");
    expect(url).toBe(`local:${NAME}`);
    expect([...((await readStoredFile(url)) ?? [])]).toEqual([1, 2, 3]);
    await removeStoredFile(url);
    expect(await readStoredFile(url)).toBeNull();
    expect(blob.put).not.toHaveBeenCalled();
  });
});

describe("on Vercel", () => {
  beforeEach(() => vi.stubEnv("BLOB_STORE_ID", "store_test"));

  it("saves the file as private", async () => {
    expect(await saveFile(NAME, BYTES, "image/png")).toBe(`blob:${NAME}`);
    expect(blob.put).toHaveBeenCalledWith(`documents/${NAME}`, expect.anything(), { access: "private", contentType: "image/png" });
  });

  it("reads it back, and returns null when it is gone", async () => {
    blob.get.mockResolvedValueOnce({ statusCode: 200, stream: new Blob([BYTES]).stream() });
    expect([...((await readStoredFile(`blob:${NAME}`)) ?? [])]).toEqual([1, 2, 3]);
    blob.get.mockResolvedValueOnce(null);
    expect(await readStoredFile(`blob:${NAME}`)).toBeNull();
  });

  it("removes it", async () => {
    await removeStoredFile(`blob:${NAME}`);
    expect(blob.del).toHaveBeenCalledWith(`documents/${NAME}`);
  });
});

it.each(["blob:../secret.png", "local:../../.env", "https://example.com/a.png", ""])("never touches %s", async (url) => {
  expect(isStoredFile(url)).toBe(false);
  expect(await readStoredFile(url)).toBeNull();
  await removeStoredFile(url);
  expect(blob.get).not.toHaveBeenCalled();
  expect(blob.del).not.toHaveBeenCalled();
});
