export default function EmptyState({
  title,
  hint,
}: {
  title: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-10 text-center">
      <p className="text-sm font-medium text-neutral-700">{title}</p>
      <p className="mt-1 text-sm text-neutral-500">{hint}</p>
    </div>
  );
}
