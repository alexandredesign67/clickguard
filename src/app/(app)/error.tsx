"use client";

import { Button, EmptyState } from "@/components/ui";

export default function ErrorBoundary({ retry }: { error: Error; retry: () => void }) {
  return <EmptyState title="Algo deu errado ao carregar esta tela" description="Verifique sua conexão e tente novamente." action={<Button variant="secondary" onClick={() => retry()}>Tentar novamente</Button>} />;
}
