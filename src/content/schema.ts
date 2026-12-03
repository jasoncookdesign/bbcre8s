import { z } from "astro/zod";

/**
 * An optional whole number. The CMS saves an emptied number field as `null`,
 * so null is treated the same as absent.
 */
export const optionalInt = (refine: (n: z.ZodNumber) => z.ZodNumber = (n) => n) =>
  z.preprocess((v) => v ?? undefined, refine(z.number().int()).optional());

/**
 * An optional web address. The CMS saves an emptied text field as "" (or
 * null), so blank values are treated the same as absent.
 */
export const optionalUrl = () =>
  z.preprocess(
    (v) => (v == null || (typeof v === "string" && v.trim() === "") ? undefined : v),
    z.string().url().optional()
  );
