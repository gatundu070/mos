import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export const envSchema = z.object({
  PORT: z.coerce
    .number({ error: "PORT must be a number" })
    .int({ error: "PORT must be a whole number" })
    .min(1, { error: "PORT must be at least 1" })
    .max(65535, { error: "PORT must be 65535 or less" }),

  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error:
      "DATABASE_URL must be a valid URL starting with postgres:// or postgresql://",
  }),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
