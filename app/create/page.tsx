"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Heart, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { ThemePicker } from "@/components/ThemePicker";
import { ThemeId } from "@/lib/themes";
import Link from "next/link";
import { toast } from "sonner";

const formSchema = z.object({
  title: z.string().trim().min(2, "Give your room a title").max(80),
  roomType: z.enum(["friends", "couple", "family", "classmates", "other"]),
  participantNames: z
    .array(z.object({ value: z.string().trim().min(1, "Required").max(40) }))
    .min(2, "Add at least two names"),
  theme: z.string(),
  description: z.string().max(300).optional(),
  addSpecialDate: z.boolean().optional(),
  specialDateLabel: z.string().optional(),
  specialDate: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

const ROOM_TYPES = [
  { value: "friends", label: "Friends" },
  { value: "couple", label: "Couple" },
  { value: "family", label: "Family" },
  { value: "classmates", label: "Classmates" },
  { value: "other", label: "Other" },
] as const;

export default function CreateRoomPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      roomType: "friends",
      theme: "soft-pink-diary",
      participantNames: [{ value: "" }, { value: "" }],
      addSpecialDate: false,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "participantNames" });
  const theme = watch("theme") as ThemeId;
  const addSpecialDate = watch("addSpecialDate");

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title,
          roomType: values.roomType,
          participantNames: values.participantNames.map((p) => p.value),
          theme: values.theme,
          description: values.description || undefined,
          specialDate:
            values.addSpecialDate && values.specialDate
              ? { label: values.specialDateLabel || "other", date: values.specialDate }
              : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Couldn't create the room. Please try again.");
        setSubmitting(false);
        return;
      }

      // Room code is only ever returned once — hand it to the success page
      // via sessionStorage rather than a URL query param, so it isn't left
      // sitting in browser history or server logs.
      sessionStorage.setItem(
        `memory-room:just-created:${data.room.shareSlug}`,
        JSON.stringify({ roomCode: data.roomCode, shareUrl: data.shareUrl, title: data.room.title })
      );
      router.push(`/r/${data.room.shareSlug}/share?created=1`);
    } catch {
      toast.error("Network hiccup — please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blush-50 via-white to-white px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="mt-4 mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-blush-400 text-white shadow-soft">
            <Heart className="h-5 w-5" fill="currentColor" strokeWidth={0} />
          </div>
          <h1 className="font-display text-3xl text-neutral-900">Create your room</h1>
          <p className="mt-2 text-sm text-neutral-500">This takes about a minute. No account needed.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-7 rounded-3xl bg-white/70 p-6 shadow-soft sm:p-8">
          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-neutral-700">
              Room title
            </label>
            <Input id="title" placeholder="Tomi & Ada's Little Space" {...register("title")} />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-neutral-700">Room type</span>
            <div className="flex flex-wrap gap-2">
              {ROOM_TYPES.map((t) => (
                <label key={t.value} className="cursor-pointer">
                  <input type="radio" value={t.value} {...register("roomType")} className="peer sr-only" />
                  <span className="inline-block rounded-full border border-neutral-200 px-4 py-2 text-sm text-neutral-600 transition-colors peer-checked:border-blush-400 peer-checked:bg-blush-50 peer-checked:text-blush-600">
                    {t.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-neutral-700">
              Who is this room for? (2–5 names)
            </span>
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <Input placeholder={`Name ${index + 1}`} {...register(`participantNames.${index}.value` as const)} />
                  {fields.length > 2 && (
                    <button
                      type="button"
                      aria-label="Remove name"
                      onClick={() => remove(index)}
                      className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-red-500 focus-ring"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {errors.participantNames && (
              <p className="mt-1 text-xs text-red-500">{errors.participantNames.message as string}</p>
            )}
            {fields.length < 5 && (
              <button
                type="button"
                onClick={() => append({ value: "" })}
                className="mt-2 inline-flex items-center gap-1 text-sm text-blush-600 hover:text-blush-700 focus-ring rounded-md"
              >
                <Plus className="h-4 w-4" /> Add another name
              </button>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-neutral-700">Theme</span>
            <ThemePicker value={theme} onChange={(id) => setValue("theme", id)} />
          </div>

          <div>
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-neutral-700">
              Description <span className="text-neutral-400 font-normal">(optional)</span>
            </label>
            <TextArea id="description" rows={3} placeholder="What is this little room for?" {...register("description")} />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-neutral-700">
              <input type="checkbox" {...register("addSpecialDate")} className="h-4 w-4 rounded border-neutral-300" />
              Add a special date
            </label>
            {addSpecialDate && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <select
                  {...register("specialDateLabel")}
                  className="min-h-[44px] rounded-xl border border-neutral-200 px-3 text-sm focus-ring"
                  defaultValue="anniversary"
                >
                  <option value="anniversary">Anniversary</option>
                  <option value="birthday">Birthday</option>
                  <option value="friendship-date">Friendship date</option>
                  <option value="graduation">Graduation</option>
                  <option value="other">Other</option>
                </select>
                <Input type="date" {...register("specialDate")} />
              </div>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Creating your room…" : "Create Memory Room"}
          </Button>
        </form>
      </div>
    </main>
  );
}
