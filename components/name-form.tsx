"use client";

import { useActionState } from "react";
import { initialState, type ActionState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, input, label } from "@/components/ui";

export default function NameForm({
  action,
  fieldId,
  labelText,
  placeholder,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  fieldId: string;
  labelText: string;
  placeholder: string;
}) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex items-start gap-3">
      <div className="grow">
        <label htmlFor={fieldId} className={label}>
          {labelText}
        </label>
        <input
          id={fieldId}
          name="name"
          type="text"
          required
          maxLength={40}
          placeholder={placeholder}
          defaultValue={state.values?.name ?? ""}
          className={input}
        />
        <FieldError message={state.errors?.name} />
      </div>
      <SubmitButton className={`${btnPrimary} mt-6`} pendingText="Adding...">
        Add
      </SubmitButton>
    </form>
  );
}
