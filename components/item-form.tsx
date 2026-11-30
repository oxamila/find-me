"use client";

import Image from "next/image";
import { useEffect, useActionState, useRef, useState } from "react";
import { initialState, type ActionState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label, select } from "@/components/ui";
import { OTHER_LOCATION } from "@/lib/constants";
import { PHOTO_ACCEPT, PHOTO_HINT, photoUrl, type StoredPhoto } from "@/lib/photos";

export type ItemValues = {
  title: string;
  description: string;
  color: string;
  reportType: string;
  dateReported: string;
  timeReported: string;
  categoryId: string;
  locationId: string;
  otherType: string;
  otherLocation: string;
};

type QuestionPair = { question: string; expectedAnswer: string };

const emptyValues: ItemValues = {
  title: "",
  description: "",
  color: "",
  reportType: "lost",
  dateReported: "",
  timeReported: "",
  categoryId: "",
  locationId: "",
  otherType: "",
  otherLocation: "",
};

// Server actions return the entered values (plus a JSON list of question
// rows) after a validation error; adopt them without touching what the user
// typed since submitting.
function valuesFrom(state: ActionState, initial?: ItemValues): ItemValues {
  return { ...emptyValues, ...initial, ...(state.values ?? {}) };
}

function questionsFrom(state: ActionState, fallback: QuestionPair[]): QuestionPair[] {
  const raw = state.values?.questions;
  if (raw === undefined) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return parsed.map((entry) => ({
      question: String((entry as QuestionPair).question ?? ""),
      expectedAnswer: String((entry as QuestionPair).expectedAnswer ?? ""),
    }));
  } catch {
    return fallback;
  }
}

export default function ItemForm({
  action,
  categories,
  locations,
  submitLabel,
  initial,
  today,
  itemId,
  photos = [],
  initialQuestions = [],
  questionsLocked = false,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  categories: { id: number; name: string }[];
  locations: { id: number; name: string }[];
  submitLabel: string;
  initial?: ItemValues;
  today: string;
  itemId?: number;
  photos?: StoredPhoto[];
  initialQuestions?: QuestionPair[];
  questionsLocked?: boolean;
}) {
  const [state, formAction] = useActionState(action, initialState);

  // React 19 resets the form after every server action, which wipes <select>
  // and file inputs (their state lives in the DOM, not in React). All fields
  // are therefore controlled, and the chosen files are kept in a ref and
  // re-attached below once React has reset the form.
  const [values, setValues] = useState<ItemValues>(() => ({
    ...emptyValues,
    ...initial,
  }));
  const [questions, setQuestions] = useState<QuestionPair[]>(initialQuestions);
  const [removedPhotos, setRemovedPhotos] = useState<Set<number>>(new Set());
  const filesRef = useRef<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [prev, setPrev] = useState<ActionState>(state);

  if (state !== prev) {
    setPrev(state);
    setValues(valuesFrom(state, initial));
    setQuestions(questionsFrom(state, questions));
  }

  useEffect(() => {
    const field = fileInputRef.current;
    if (!field || (field.files?.length ?? 0) > 0 || filesRef.current.length === 0) {
      return;
    }
    const transfer = new DataTransfer();
    for (const file of filesRef.current) transfer.items.add(file);
    field.files = transfer.files;
  }, [state]);

  // The same React 19 reset also drops <select> values: React re-applies the
  // controlled text inputs but leaves selects on their default option. The
  // reset runs in the commit phase, so pushing the chosen values back from
  // this effect (passive, afterwards) restores them.
  useEffect(() => {
    const form = fileInputRef.current?.form;
    if (!form) return;
    for (const name of ["categoryId", "locationId"] as const) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLSelectElement) field.value = values[name];
    }
  }, [state, values]);

  const set = (key: keyof ItemValues) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value }));

  const setQuestion = (index: number, key: keyof QuestionPair) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setQuestions((current) =>
        current.map((pair, i) =>
          i === index ? { ...pair, [key]: event.target.value } : pair,
        ),
      );

  const addQuestion = () =>
    setQuestions((current) =>
      current.length >= 5
        ? current
        : [...current, { question: "", expectedAnswer: "" }],
    );

  const removeQuestion = (index: number) =>
    setQuestions((current) => current.filter((_, i) => i !== index));

  const selectedCategory = categories.find(
    (category) => String(category.id) === values.categoryId,
  );
  const needsOtherType = selectedCategory?.name === "Other";
  const needsOtherLocation = values.locationId === OTHER_LOCATION;

  return (
    <form action={formAction} className={`${card} space-y-5`}>
      {itemId !== undefined && <input type="hidden" name="itemId" value={itemId} />}
      <div className="flex flex-wrap gap-6">
        <fieldset className="flex items-center gap-4">
          <legend className={label}>Report type</legend>
          <label className="mt-2 flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="reportType"
              value="lost"
              checked={values.reportType === "lost"}
              onChange={set("reportType")}
              className="h-4 w-4 border-zinc-300 accent-zinc-900"
            />
            Lost
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="reportType"
              value="found"
              checked={values.reportType === "found"}
              onChange={set("reportType")}
              className="h-4 w-4 border-zinc-300 accent-zinc-900"
            />
            Found
          </label>
        </fieldset>
        <div className="self-end">
          <FieldError message={state.errors?.reportType} />
        </div>
      </div>

      <div>
        <label htmlFor="title" className={label}>
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={100}
          value={values.title}
          onChange={set("title")}
          className={input}
        />
        <FieldError message={state.errors?.title} />
      </div>

      <div>
        <label htmlFor="description" className={label}>
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          required
          maxLength={1000}
          value={values.description}
          onChange={set("description")}
          className={input}
        />
        <FieldError message={state.errors?.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="color" className={label}>
            Colour
          </label>
          <input
            id="color"
            name="color"
            type="text"
            required
            maxLength={40}
            placeholder="e.g. black with a red stripe"
            value={values.color}
            onChange={set("color")}
            className={input}
          />
          <FieldError message={state.errors?.color} />
        </div>

        <div>
          <label htmlFor="dateReported" className={label}>
            Date
          </label>
          <input
            id="dateReported"
            name="dateReported"
            type="date"
            required
            max={today}
            value={values.dateReported}
            onChange={set("dateReported")}
            className={input}
          />
          <FieldError message={state.errors?.dateReported} />
        </div>

        <div>
          <label htmlFor="timeReported" className={label}>
            Time <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <input
            id="timeReported"
            name="timeReported"
            type="time"
            value={values.timeReported}
            onChange={set("timeReported")}
            className={input}
          />
          <FieldError message={state.errors?.timeReported} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className={label}>
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            value={values.categoryId}
            onChange={set("categoryId")}
            className={select}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <FieldError message={state.errors?.categoryId} />
        </div>

        <div>
          <label htmlFor="locationId" className={label}>
            Location
          </label>
          <select
            id="locationId"
            name="locationId"
            required
            value={values.locationId}
            onChange={set("locationId")}
            className={select}
          >
            <option value="">Choose a location</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
            <option value={OTHER_LOCATION}>Other</option>
          </select>
          <FieldError message={state.errors?.locationId} />
        </div>
      </div>

      {needsOtherLocation && (
        <div>
          <label htmlFor="otherLocation" className={label}>
            Where exactly is it?
          </label>
          <input
            id="otherLocation"
            name="otherLocation"
            type="text"
            maxLength={40}
            placeholder='e.g. "Behind the science block"'
            value={values.otherLocation}
            onChange={set("otherLocation")}
            className={input}
          />
          <p className="mt-1 text-xs text-zinc-500">
            Shown as the location on your report and added to the location
            filter.
          </p>
          <FieldError message={state.errors?.otherLocation} />
        </div>
      )}

      {needsOtherType && (
        <div>
          <label htmlFor="otherType" className={label}>
            What kind of item is it?
          </label>
          <input
            id="otherType"
            name="otherType"
            type="text"
            maxLength={40}
            placeholder='e.g. "Laptop", "Calculator", "Umbrella"'
            value={values.otherType}
            onChange={set("otherType")}
            className={input}
          />
          <p className="mt-1 text-xs text-zinc-500">
            Shown instead of &quot;Other&quot; on your report and included in search.
          </p>
          <FieldError message={state.errors?.otherType} />
        </div>
      )}

      {questionsLocked ? (
        initialQuestions.length > 0 && (
          <div>
            <label className={label}>
              Verification questions{" "}
              <span className="font-normal text-zinc-400">(locked)</span>
            </label>
            <p className="mt-1 text-xs text-zinc-500">
              Someone has already claimed this item, so the questions cannot be
              changed while their answers are being reviewed.
            </p>
            <ul className="mt-2 space-y-1">
              {initialQuestions.map((pair, index) => (
                <li
                  key={index}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700"
                >
                  {index + 1}. {pair.question}
                </li>
              ))}
            </ul>
          </div>
        )
      ) : (
        <div>
          <label className={label}>
            Verification questions{" "}
            <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <p className="mt-1 text-xs text-zinc-500">
            Ask things only the real owner can answer, that are not written in the
            listing. Every claimant must answer all of them; you keep the expected
            answers to yourself.
          </p>

          {state.errors?._ && (
            <p
              role="alert"
              className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {state.errors._}
            </p>
          )}

          <div className="mt-3 space-y-3">
            {questions.map((pair, index) => (
              <div
                key={index}
                className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-zinc-500">
                    Question {index + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeQuestion(index)}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
                  >
                    Remove
                  </button>
                </div>

                <input
                  name="question"
                  type="text"
                  maxLength={200}
                  placeholder="e.g. What is written on the white sticker inside the lid?"
                  value={pair.question}
                  onChange={setQuestion(index, "question")}
                  className={input}
                  aria-label={`Question ${index + 1}`}
                />
                <FieldError message={state.errors?.[`question-${index}`]} />

                <input
                  name="expectedAnswer"
                  type="text"
                  maxLength={300}
                  placeholder="The correct answer you expect"
                  value={pair.expectedAnswer}
                  onChange={setQuestion(index, "expectedAnswer")}
                  className={input}
                  aria-label={`Expected answer ${index + 1}`}
                />
                <FieldError message={state.errors?.[`answer-${index}`]} />

                <p className="text-xs text-zinc-500">
                  Only you and the admins ever see this answer.
                </p>
              </div>
            ))}
          </div>

          {questions.length < 5 && (
            <button
              type="button"
              onClick={addQuestion}
              className="mt-3 rounded-lg border border-dashed border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
            >
              + Add another question
            </button>
          )}
        </div>
      )}

      <div>
        <label htmlFor="photos" className={label}>
          Photos
        </label>

        {photos.length > 0 && itemId !== undefined && (
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((photo) => (
              <figure key={photo.imageId} className="space-y-1">
                <Image
                  src={photoUrl(itemId, photo.fileName)}
                  alt={initial?.title ?? "Item photo"}
                  width={160}
                  height={96}
                  className={`h-24 w-full rounded-lg border border-zinc-200 object-cover ${
                    removedPhotos.has(photo.imageId) ? "opacity-40" : ""
                  }`}
                />
                <label className="flex items-center gap-2 text-xs text-zinc-600">
                  <input
                    type="checkbox"
                    name="removePhoto"
                    value={photo.imageId}
                    checked={removedPhotos.has(photo.imageId)}
                    onChange={() =>
                      setRemovedPhotos((current) => {
                        const next = new Set(current);
                        if (next.has(photo.imageId)) next.delete(photo.imageId);
                        else next.add(photo.imageId);
                        return next;
                      })
                    }
                    className="h-4 w-4 rounded border-zinc-300 accent-zinc-900"
                  />
                  Remove
                </label>
              </figure>
            ))}
          </div>
        )}

        <input
          id="photos"
          ref={fileInputRef}
          name="photos"
          type="file"
          multiple
          accept={PHOTO_ACCEPT}
          onChange={(event) => {
            filesRef.current = Array.from(event.target.files ?? []);
          }}
          className="mt-2 block w-full text-sm text-zinc-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-zinc-300 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-zinc-700 hover:file:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
        />
        <p className="mt-1 text-xs text-zinc-500">{PHOTO_HINT}</p>
        <FieldError message={state.errors?.photos} />
      </div>

      <SubmitButton className={btnPrimary} pendingText="Saving...">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
