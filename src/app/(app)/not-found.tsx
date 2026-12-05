import { EmptyState, LinkButton } from "@/components/ui";

export default function NotFound() {
  return <EmptyState title="Registro não encontrado" description="Ele pode ter sido removido ou pertence a outro estúdio." action={<LinkButton href="/" variant="secondary">Voltar ao início</LinkButton>} />;
}
