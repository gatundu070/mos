import crypto from "crypto";

interface MultiplierResult {
  serverSeed: string;
  clientSeed: string;
  roundHash: string;
  multiplier: number;
}

interface GenerateMultiplierParams {
  serverSeed: string;
  clientSeed: string;
  houseEdgePercent?: number;
}

/**
 * 13 hex characters = 52 bits, which is within
 * js Number.MAX_SAFE_INTEGER (2^53 - 1).
 */
const HEX_SLICE_LEN = 13;

export function generateMultiplier(
  params: GenerateMultiplierParams,
): MultiplierResult {
  const { serverSeed, clientSeed, houseEdgePercent = 0 } = params;

  if (!serverSeed.trim()) {
    throw new Error("Server seed cannot be whitespaces or an empty string");
  }

  if (!clientSeed.trim()) {
    throw new Error("Client seed cannot be whitespaces or an empty string");
  }

  if (houseEdgePercent < 0 || houseEdgePercent > 100) {
    throw new Error("House edge percent must be >= 0 and <= 100");
  }

  const combinedSeeds = `${serverSeed}${clientSeed}`;

  const roundHash = crypto
    .createHash("sha256")
    .update(combinedSeeds)
    .digest("hex");

  // Take the first 13 hex characters (52 bits)
  const slicedHash = roundHash.slice(0, HEX_SLICE_LEN);
  const hashAsInteger = parseInt(slicedHash, 16);

  // maxValue is one more than the largest possible hash value,
  // so normalizedValue is always below 1.
  const numBits = slicedHash.length * 4;
  const maxValue = Math.pow(2, numBits);

  // Normalized value in range [0, 1)
  const normalizedValue = hashAsInteger / maxValue;

  const multiplier = (100 - houseEdgePercent) / (1 - normalizedValue);

  const finalMultiplier = Math.max(100, Math.floor(multiplier)) / 100;

  return { serverSeed, clientSeed, roundHash, multiplier: finalMultiplier };
}

export interface ServerSeedPair {
  serverSeed: string;
  serverSeedHash: string;
}

export const NUM_BYTES = 24;

export function generateServerSeed(): ServerSeedPair {
  const serverSeed = crypto.randomBytes(NUM_BYTES).toString("base64url");

  const serverSeedHash = crypto
    .createHash("sha256")
    .update(serverSeed)
    .digest("hex");

  return { serverSeed, serverSeedHash };
}
