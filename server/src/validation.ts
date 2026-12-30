import { z } from "zod";
import { HttpError } from "./errors.js";

const POSTGRES_INT_MAX = 2_147_483_647;

export const idSchema = z
  .string()
  .regex(/^[1-9]\d{0,9}$/, "must be a positive whole number")
  .transform(Number)
  .refine((id) => id <= POSTGRES_INT_MAX, "is too large");

export const textSchema = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .refine((text) => !text.includes("\0"), "contains an invalid character");

export function parseInput<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
): z.output<Schema> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  throw new HttpError(
    400,
    `Invalid ${issue?.path.join(".") || "input"}: ${issue?.message ?? ""}`,
  );
}
