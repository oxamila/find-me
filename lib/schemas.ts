import { z } from "zod";
import { OTHER_LOCATION } from "./constants";
import { todayISO } from "./date";

export const dateField = z
  .string("Date is required")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine(
    (value) => new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value,
    "Enter a real date",
  )
  .refine((value) => value <= todayISO(), "Date cannot be in the future");

export const idField = (label: string) =>
  z.coerce
    .number(`Choose a ${label}`)
    .int(`Choose a ${label}`)
    .positive(`Choose a ${label}`);

export const emailField = z
  .email("Enter a valid email address")
  .max(120, "Email must be 120 characters or fewer")
  .transform((value) => value.toLowerCase());

export const passwordField = z
  .string("Password is required")
  .min(8, "Password must be at least 8 characters")
  .max(100, "Password must be 100 characters or fewer")
  .refine((value) => /[a-zA-Z]/.test(value) && /\d/.test(value), {
    message: "Password must contain a letter and a number",
  });

export const registerSchema = z
  .object({
    fullName: z
      .string("Full name is required")
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name must be 80 characters or fewer"),
    email: emailField,
    phone: z
      .string()
      .refine(
        (value) => value === "" || /^[0-9+\- ]{7,20}$/.test(value),
        "Phone must be 7 to 20 digits (you may use + and -)",
      ),
    role: z.enum(["student", "staff"], "Choose student or staff"),
    password: passwordField,
    confirmPassword: z.string("Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string("Password is required").min(1, "Password is required"),
});

export const itemSchema = z.object({
  title: z
    .string("Title is required")
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must be 100 characters or fewer"),
  description: z
    .string("Description is required")
    .min(5, "Description must be at least 5 characters")
    .max(1000, "Description must be 1000 characters or fewer"),
  color: z
    .string("Colour is required")
    .min(2, "Colour must be at least 2 characters")
    .max(40, "Colour must be 40 characters or fewer"),
  reportType: z.enum(["lost", "found"], "Choose lost or found"),
  dateReported: dateField,
  // Optional time of day the item was lost or found (HH:MM); empty means the
  // exact time is unknown and stores as NULL.
  timeReported: z
    .string()
    .max(5, "Use the format HH:MM")
    .refine(
      (value) => value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
      "Use the format HH:MM",
    ),
  categoryId: idField("category"),
  // Either an existing location id or the form's "Other" sentinel with a
  // typed place; the action resolves the sentinel to a real location id.
  locationId: z
    .string("Choose a location")
    .refine(
      (value) =>
        value === OTHER_LOCATION ||
        (value !== "" && Number.isInteger(Number(value)) && Number(value) > 0),
      "Choose a location",
    ),
  // Only shown when the category is "Other" (the action knows the category and
  // enforces it). Empty for every other category so it stores as NULL.
  otherType: z
    .string()
    .max(40, "The item type must be 40 characters or fewer")
    .refine(
      (value) => value === "" || value.trim().length >= 3,
      "Describe the item type (at least 3 characters)",
    ),
});

// One verification question of an item: question and expected answer are a
// pair and only ever submitted together (zipper in the item action).
export const questionPairSchema = z.object({
  question: z
    .string("The question is required")
    .min(8, "Ask a full question (at least 8 characters)")
    .max(200, "The question must be 200 characters or fewer"),
  expectedAnswer: z
    .string("The expected answer is required")
    .min(3, "The expected answer must be at least 3 characters")
    .max(300, "The expected answer must be 300 characters or fewer"),
});

export const claimSchema = z.object({
  proofAnswer: z
    .string("An answer is required")
    .min(3, "Your answer must be at least 3 characters")
    .max(300, "Your answer must be 300 characters or fewer"),
});

export const messageBody = z
  .string("Write a message first")
  .min(1, "Write a message first")
  .max(2000, "Messages must be 2000 characters or fewer");

export const flagReason = z
  .string("Describe what looks wrong")
  .min(3, "Describe what looks wrong (at least 3 characters)")
  .max(500, "The reason must be 500 characters or fewer");

export const nameField = z
  .string("Name is required")
  .min(2, "Name must be at least 2 characters")
  .max(40, "Name must be 40 characters or fewer");

export const statusField = z.enum(["open", "claimed", "returned"], "Choose a status");

export const decisionField = z.enum(["approved", "rejected"], "Choose approve or reject");

export const roleField = z.enum(["student", "staff", "admin"], "Choose a role");

function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function parse<T extends z.ZodType>(
  schema: T,
  data: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; errors: Record<string, string> } {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, errors: fieldErrors(result.error) };
}
