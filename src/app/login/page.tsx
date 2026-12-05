import type { Metadata } from "next";
import { LogoMark } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-9 flex flex-col items-center text-center">
          <LogoMark className="mb-5 size-14" />
          <h1 className="text-[22px] font-semibold tracking-[0.16em]">
            CLICK<span className="text-accent">GUARD</span>
          </h1>
          <p className="mt-2 text-sm text-muted">Proteção e rastreabilidade das suas fotografias.</p>
        </div>
        <LoginForm />
        <p className="mt-8 text-center text-xs leading-relaxed text-faint">
          Acesso restrito. As contas são criadas pelo administrador.
        </p>
      </div>
    </main>
  );
}
