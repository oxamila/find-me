"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { register } from "@/lib/actions/auth";
import { initialState, type ActionState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label, select } from "@/components/ui";

export default function RegisterForm() {
  const [state, formAction] = useActionState(register, initialState);

  // React 19 resets the form after the server action, which snaps the role
  // <select> back to its mount value — keep it controlled instead.
  const [role, setRole] = useState("student");
  const [prev, setPrev] = useState<ActionState>(state);
  if (state !== prev) {
    setPrev(state);
    if (state.values?.role) setRole(state.values.role);
  }

  return (
    <form action={formAction} className={`${card} space-y-4`}>
      <div>
        <label htmlFor="fullName" className={label}>
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          defaultValue={state.values?.fullName ?? ""}
          className={input}
        />
        <FieldError message={state.errors?.fullName} />
      </div>

      <div>
        <label htmlFor="email" className={label}>
          University email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email ?? ""}
          className={input}
        />
        <FieldError message={state.errors?.email} />
      </div>

      <div>
        <label htmlFor="phone" className={label}>
          Phone <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={state.values?.phone ?? ""}
          className={input}
        />
        <FieldError message={state.errors?.phone} />
      </div>

      <div>
        <label htmlFor="role" className={label}>
          I am a
        </label>
        <select
          id="role"
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value)}
          className={select}
        >
          <option value="student">Student</option>
          <option value="staff">Staff</option>
        </select>
        <FieldError message={state.errors?.role} />
      </div>

      <div>
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className={input}
        />
        <FieldError message={state.errors?.password} />
      </div>

      <div>
        <label htmlFor="confirmPassword" className={label}>
          Confirm password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          className={input}
        />
        <FieldError message={state.errors?.confirmPassword} />
      </div>

      <SubmitButton className={btnPrimary} pendingText="Creating account...">
        Create account
      </SubmitButton>

      <p className="text-sm text-zinc-500">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-zinc-900 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
