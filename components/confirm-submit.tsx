"use client";

// Wraps a server action in a confirmation step before the form is submitted.
export default function ConfirmSubmit({
  action,
  name,
  value,
  confirmText,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  name: string;
  value: string | number;
  confirmText: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <form action={action} className="inline">
      <input type="hidden" name={name} value={value} />
      <button
        type="submit"
        className={className}
        onClick={(event) => {
          if (!window.confirm(confirmText)) event.preventDefault();
        }}
      >
        {children}
      </button>
    </form>
  );
}
