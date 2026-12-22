import { describe, expect, it } from "vitest";
import { generateMultiplier, generateServerSeed } from "../generator.js";

const validParams = {
  serverSeed: "server-seed",
  clientSeed: "client-seed",
};

describe("GenerateMultiplier", () => {
  describe("validation", () => {
    it("throws on an empty server seed", () => {
      expect(() =>
        generateMultiplier({ ...validParams, serverSeed: "" }),
      ).toThrow("Server seed cannot be whitespaces or an empty string");
    });

    it("throws on a whitespace-only server seed", () => {
      expect(() =>
        generateMultiplier({ ...validParams, serverSeed: "   " }),
      ).toThrow("Server seed cannot be whitespaces or an empty string");
    });

    it("throws on an empty client seed", () => {
      expect(() =>
        generateMultiplier({ ...validParams, clientSeed: "" }),
      ).toThrow("Client seed cannot be whitespaces or an empty string");
    });

    it("throws on a whitespace-only client seed", () => {
      expect(() =>
        generateMultiplier({ ...validParams, clientSeed: "   " }),
      ).toThrow("Client seed cannot be whitespaces or an empty string");
    });

    it.each([-1, 101])("throws when house edge is %i", (houseEdgePercent) => {
      expect(() =>
        generateMultiplier({ ...validParams, houseEdgePercent }),
      ).toThrow("House edge percent must be >= 0 and <= 100");
    });

    it.each([0, 100])("accepts a house edge of %i", (houseEdgePercent) => {
      expect(() =>
        generateMultiplier({ ...validParams, houseEdgePercent }),
      ).not.toThrow();
    });
  });

  describe("output", () => {
    it("returns the expected result for a known input (0% edge)", () => {
      expect(generateMultiplier(validParams)).toEqual({
        serverSeed: "server-seed",
        clientSeed: "client-seed",
        roundHash:
          "82721782221b64955c4b10d9093105e9cf68097250c8638fdefc9b97474f6c23",
        multiplier: 2.03,
      });
    });

    it("applies the house edge to a known input (1% edge)", () => {
      // Same hash as above, so only the edge changes the result.
      const { multiplier } = generateMultiplier({
        ...validParams,
        houseEdgePercent: 1,
      });
      expect(multiplier).toBe(2.01);
    });

    it("roundHash is the SHA-256 of serverSeed + clientSeed", () => {
      const { roundHash } = generateMultiplier(validParams);
      expect(roundHash).toBe(
        "82721782221b64955c4b10d9093105e9cf68097250c8638fdefc9b97474f6c23",
      );
    });

    it("is deterministic for the same input", () => {
      const a = generateMultiplier({ ...validParams, houseEdgePercent: 1 });
      const b = generateMultiplier({ ...validParams, houseEdgePercent: 1 });
      expect(a).toEqual(b);
    });

    it("produces a different hash for different client seeds", () => {
      const a = generateMultiplier({ ...validParams, clientSeed: "a" });
      const b = generateMultiplier({ ...validParams, clientSeed: "b" });
      expect(a.roundHash).not.toBe(b.roundHash);
    });

    it("produces a different hash for different server seeds", () => {
      const a = generateMultiplier({ ...validParams, serverSeed: "a" });
      const b = generateMultiplier({ ...validParams, serverSeed: "b" });
      expect(a.roundHash).not.toBe(b.roundHash);
    });

    it("matches the formula computed independently from the hash", () => {
      const { roundHash, multiplier } = generateMultiplier({
        ...validParams,
        houseEdgePercent: 1,
      });
      const r = parseInt(roundHash.slice(0, 13), 16) / 2 ** 52;
      const expected = Math.max(100, Math.floor(99 / (1 - r))) / 100;
      expect(multiplier).toBe(expected);
    });
  });

  describe("multiplier rules", () => {
    const rounds = Array.from({ length: 5000 }, (_, i) =>
      generateMultiplier({
        serverSeed: "server-seed",
        clientSeed: `client-${i}`,
        houseEdgePercent: 1,
      }),
    );

    it("is never below 1.00", () => {
      for (const { multiplier } of rounds) {
        expect(multiplier).toBeGreaterThanOrEqual(1);
      }
    });

    it("is always finite", () => {
      for (const { multiplier } of rounds) {
        expect(Number.isFinite(multiplier)).toBe(true);
      }
    });

    it("has at most 2 decimal places", () => {
      for (const { multiplier } of rounds) {
        const scaled = multiplier * 100;
        expect(Math.abs(scaled - Math.round(scaled))).toBeLessThan(1e-9);
      }
    });

    it("always returns 1.00 when house edge is 100", () => {
      for (let i = 0; i < 100; i++) {
        const { multiplier } = generateMultiplier({
          serverSeed: "server-seed",
          clientSeed: `client-${i}`,
          houseEdgePercent: 100,
        });
        expect(multiplier).toBe(1);
      }
    });
  });
});

describe("GenerateServerSeed", () => {
  describe("return shape", () => {
    it("returns only serverSeed and serverSeedHash", () => {
      const result = generateServerSeed();

      expect(Object.keys(result).sort()).toEqual([
        "serverSeed",
        "serverSeedHash",
      ]);
    });
  });

  describe("serverSeed", () => {
    it("is an unpadded base64url string", () => {
      const { serverSeed } = generateServerSeed();

      expect(serverSeed).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it("encodes exactly 24 random bytes", () => {
      const { serverSeed } = generateServerSeed();

      expect(serverSeed).toHaveLength(32);
    });

    it("is unique across many calls", () => {
      const sampleSize = 1000;
      const seeds = new Set(
        Array.from(
          { length: sampleSize },
          () => generateServerSeed().serverSeed,
        ),
      );

      expect(seeds.size).toBe(sampleSize);
    });
  });

  describe("serverSeedHash", () => {
    it("is a 64-character lowercase hex string", () => {
      const { serverSeedHash } = generateServerSeed();

      expect(serverSeedHash).toMatch(/^[a-f0-9]{64}$/);
    });
  });
});
