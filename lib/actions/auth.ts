"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { createSession, destroySession } from "../auth";
import { db } from "../db";
import { loginSchema, parse, registerSchema } from "../schemas";
import { singleLine } from "../sanitize";
import type { ActionState, Role } from "../types";

function text(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function register(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const input = {
    fullName: singleLine(formData.get("fullName")),
    email: singleLine(formData.get("email")),
    phone: singleLine(formData.get("phone")),
    role: singleLine(formData.get("role")),
    password: text(formData.get("password")),
    confirmPassword: text(formData.get("confirmPassword")),
  };

  const result = parse(registerSchema, input);
  if (!result.ok) return { errors: result.errors, values: input };

  const exists = db.prepare("SELECT 1 FROM users WHERE email = ?").get(result.data.email);
  if (exists) {
    return {
      errors: { email: "An account with this email already exists" },
      values: input,
    };
  }

  try {
    const info = db
      .prepare(
        `INSERT INTO users (full_name, email, phone, role, password_hash)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        result.data.fullName,
        result.data.email,
        result.data.phone === "" ? null : result.data.phone,
        result.data.role,
        bcrypt.hashSync(result.data.password, 10),
      );

    const user = db
      .prepare("SELECT user_id, full_name, role FROM users WHERE user_id = ?")
      .get(Number(info.lastInsertRowid)) as {
      user_id: number;
      full_name: string;
      role: Role;
    };

    await createSession(user);
  } catch {
    return {
      errors: { email: "An account with this email already exists" },
      values: input,
    };
  }

  redirect("/items?notice=Your account has been created");
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const input = {
    email: singleLine(formData.get("email")),
    password: text(formData.get("password")),
  };

  const result = parse(loginSchema, input);
  if (!result.ok) return { errors: result.errors, values: input };

  const user = db
    .prepare(
      "SELECT user_id, full_name, email, role, password_hash FROM users WHERE email = ?",
    )
    .get(result.data.email) as
    | { user_id: number; full_name: string; email: string; role: Role; password_hash: string }
    | undefined;

  if (user && bcrypt.compareSync(input.password, user.password_hash)) {
    await createSession({
      user_id: user.user_id,
      full_name: user.full_name,
      role: user.role,
    });
    redirect("/items?notice=Welcome back");
  }

  return { errors: { _: "Invalid email or password" }, values: input };
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
