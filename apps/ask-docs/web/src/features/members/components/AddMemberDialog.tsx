import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { XIcon } from "lucide-react"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/lib/api"

import { useAddMember } from "../api/members-api"
import type { AssignableRole } from "../api/types"

const addMemberSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
})

type AddMemberValues = z.infer<typeof addMemberSchema>

export function AddMemberDialog({
  open,
  canChooseRole,
  onClose,
}: {
  open: boolean
  canChooseRole: boolean
  onClose: () => void
}) {
  if (!open) return null
  return (
    <AddMemberDialogContent
      canChooseRole={canChooseRole}
      onClose={onClose}
    />
  )
}

function AddMemberDialogContent({
  canChooseRole,
  onClose,
}: {
  canChooseRole: boolean
  onClose: () => void
}) {
  const addMutation = useAddMember()
  const [role, setRole] = useState<AssignableRole>("member")

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<AddMemberValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: "" },
  })

  useEffect(() => {
    setFocus("email")
  }, [setFocus])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !addMutation.isPending) {
        onClose()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [addMutation.isPending, onClose])

  async function onSubmit(values: AddMemberValues) {
    try {
      await addMutation.mutateAsync({
        email: values.email,
        role: canChooseRole ? role : "member",
      })
      onClose()
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 409 || error.status === 422)
      ) {
        setError("email", { message: error.message })
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !addMutation.isPending) onClose()
      }}
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-member-title"
        noValidate
        className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-lg"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="add-member-title"
              className="font-heading text-lg leading-[26px] font-semibold text-foreground"
            >
              Add member
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Allow a colleague to sign in to AskDocs.
            </p>
          </div>
          <button
            type="button"
            disabled={addMutation.isPending}
            aria-label="Close modal"
            onClick={onClose}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </button>
        </header>

        <Field data-invalid={Boolean(errors.email) || undefined}>
          <FieldLabel htmlFor="add-member-email">Email address</FieldLabel>
          <Input
            id="add-member-email"
            type="email"
            autoComplete="email"
            placeholder="colleague@company.com"
            aria-invalid={Boolean(errors.email)}
            disabled={addMutation.isPending}
            {...register("email")}
          />
          <FieldError errors={[errors.email]} />
        </Field>

        {canChooseRole && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-foreground">Role</span>
            <div
              role="radiogroup"
              aria-label="Member role"
              className="grid grid-cols-2 gap-2.5"
            >
              {(["member", "admin"] as const).map((choice) => {
                const active = role === choice
                return (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={active}
                    disabled={addMutation.isPending}
                    onClick={() => setRole(choice)}
                    className={`rounded border px-3.5 py-2.5 text-center text-sm font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:bg-surface-low"
                    }`}
                  >
                    {choice === "member" ? "Member" : "Admin"}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <footer className="flex items-center justify-end gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={addMutation.isPending}
            onClick={onClose}
            className="rounded px-4 py-2 text-sm font-medium"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={addMutation.isPending}
            className="rounded px-4 py-2 text-sm font-medium"
          >
            {addMutation.isPending ? "Adding…" : "Add member"}
          </Button>
        </footer>
      </form>
    </div>
  )
}
