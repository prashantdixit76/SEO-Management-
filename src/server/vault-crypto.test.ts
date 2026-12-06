import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { decryptVaultSecret, encryptVaultSecret } from "./vault-crypto";

beforeAll(() => {
  vi.stubGlobal("crypto", webcrypto);
});

const TEST_KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const OTHER_KEY = "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

describe("AES-256-GCM vault encryption", () => {
  it("encrypts and decrypts secrets round-trip with unique IVs", async () => {
    const a = await encryptVaultSecret("SuperSecret!2026", TEST_KEY);
    const b = await encryptVaultSecret("SuperSecret!2026", TEST_KEY);

    expect(a.iv).not.toBe(b.iv);
    expect(a.ciphertext).not.toBe(b.ciphertext);
    expect(a.ciphertext).not.toContain("SuperSecret!2026");

    await expect(decryptVaultSecret(a.ciphertext, a.iv, TEST_KEY)).resolves.toBe(
      "SuperSecret!2026",
    );
    await expect(decryptVaultSecret(b.ciphertext, b.iv, TEST_KEY)).resolves.toBe(
      "SuperSecret!2026",
    );
  });

  it("rejects decryption with the wrong key or tampered ciphertext", async () => {
    const encrypted = await encryptVaultSecret("SensitiveToken", TEST_KEY);
    await expect(
      decryptVaultSecret(encrypted.ciphertext, encrypted.iv, OTHER_KEY),
    ).rejects.toThrow();
  });

  it("rejects invalid key lengths", async () => {
    await expect(encryptVaultSecret("test", "short-key")).rejects.toThrow("64-character hex");
  });
});
