"use client";

import { useActionState } from "react";
import { signIn } from "@/actions/auth";
import { FormMessage, SubmitButton, TextField } from "@/components/ui/form";

export function LoginForm() {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <TextField name="email" label="E-mail" type="email" autoComplete="email" required state={state} />
      <TextField
        name="password"
        label="Senha"
        type="password"
        autoComplete="current-password"
        required
        state={{ ...state, values: undefined }}
      />
      <FormMessage state={state.error ? { error: state.error } : undefined} />
      <SubmitButton pendingLabel="Entrando…" className="mt-1 w-full">
        Entrar
      </SubmitButton>
    </form>
  );
}
