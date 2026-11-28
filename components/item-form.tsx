"use client";

import Image from "next/image";
import { useActionState } from "react";
import { initialState, type ActionState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label, select } from "@/components/ui";
import { PHOTO_ACCEPT, PHOTO_HINT, photoUrl, type StoredPhoto } from "@/lib/photos";

export type ItemValues = {
  title: string;
  description: string;
  color: string;
  reportType: string;
  dateReported: string;
  categoryId: string;
  locationId: string;
  verificationQuestion: string;
  expectedAnswer: string;
};

const emptyValues: ItemValues = {
  title: "",
  description: "",
  color: "",
  reportType: "lost",
  dateReported: "",
  categoryId: "",
  locationId: "",
  verificationQuestion: "",
  expectedAnswer: "",
};

export default function ItemForm({
  action,
  categories,
  locations,
  submitLabel,
  initial,
  today,
  itemId,
  photos = [],
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  categories: { id: number; name: string }[];
  locations: { id: number; name: string }[];
  submitLabel: string;
  initial?: ItemValues;
  today: string;
  itemId?: number;
  photos?: StoredPhoto[];
}) {
  const [state, formAction] = useActionState(action, initialState);

  const value = (key: keyof ItemValues): string =>
    state.values?.[key] ?? initial?.[key] ?? emptyValues[key];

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
              defaultChecked={value("reportType") === "lost"}
              className="h-4 w-4 border-zinc-300 accent-zinc-900"
            />
            Lost
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="radio"
              name="reportType"
              value="found"
              defaultChecked={value("reportType") === "found"}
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
          defaultValue={value("title")}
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
          defaultValue={value("description")}
          className={input}
        />
        <FieldError message={state.errors?.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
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
            defaultValue={value("color")}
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
            defaultValue={value("dateReported")}
            className={input}
          />
          <FieldError message={state.errors?.dateReported} />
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
            defaultValue={value("categoryId")}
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
            defaultValue={value("locationId")}
            className={select}
          >
            <option value="">Choose a location</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
          <FieldError message={state.errors?.locationId} />
        </div>
      </div>

      <div>
        <label htmlFor="verificationQuestion" className={label}>
          Verification question <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <input
          id="verificationQuestion"
          name="verificationQuestion"
          type="text"
          maxLength={200}
          placeholder="e.g. What is written on the white sticker inside the lid?"
          defaultValue={value("verificationQuestion")}
          className={input}
        />
        <p className="mt-1 text-xs text-zinc-500">
          Ask something only the real owner can answer, that is not written in the
          listing. Claimants will be asked this question.
        </p>
        <FieldError message={state.errors?.verificationQuestion} />
      </div>

      <div>
        <label htmlFor="expectedAnswer" className={label}>
          Expected answer <span className="font-normal text-zinc-400">(optional)</span>
        </label>
        <input
          id="expectedAnswer"
          name="expectedAnswer"
          type="text"
          maxLength={300}
          placeholder="The correct answer you expect"
          defaultValue={value("expectedAnswer")}
          className={input}
        />
        <p className="mt-1 text-xs text-zinc-500">
          Only you and the admins ever see this answer, so nobody can copy it from
          the public listing. Add both fields or leave both empty.
        </p>
        <FieldError message={state.errors?.expectedAnswer} />
      </div>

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
                  className="h-24 w-full rounded-lg border border-zinc-200 object-cover"
                />
                <label className="flex items-center gap-2 text-xs text-zinc-600">
                  <input
                    type="checkbox"
                    name="removePhoto"
                    value={photo.imageId}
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
          name="photos"
          type="file"
          multiple
          accept={PHOTO_ACCEPT}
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
