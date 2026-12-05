# ClickGuard: arquitetura técnica

## 1. Visão geral

```
Navegador / PWA (celular e computador)
   │  HTML em streaming (React Server Components) + Server Actions
   ▼
Next.js na Vercel ── proxy.ts (sessão) ── DAL getContext() (usuário + estúdio)
   │  supabase-js com o JWT do usuário (nunca a service role)
   ▼
Supabase
   ├─ Postgres: RLS por estúdio, máquina de estados, auditoria por trigger
   ├─ Auth
   └─ Storage privado: photos/ e evidence/ ({studio_id}/…)
```

**Duas barreiras de autorização:** o servidor sempre resolve o estúdio do usuário (DAL) e filtra por `studio_id`. Mesmo que uma consulta esqueça esse filtro, o RLS do Postgres impede acesso a dados de outro estúdio. Isso foi testado: um segundo usuário não enxerga nem altera dados do primeiro, nem no banco nem no storage.

## 2. Decisões

| Decisão | Motivo |
|---|---|
| Multi-tenant desde o início (`studios` + `studio_members`) | A Etapa 4 (SaaS) não exige migrar dados. Hoje cada usuário novo ganha um estúdio próprio. |
| Mudança de status apenas via `change_incident_status()` | Um trigger bloqueia `UPDATE` direto de status e de confirmação. A função valida a transição, exige justificativa e grava o histórico na mesma transação. |
| Confirmação exige pessoa + foto original + "aquisição não localizada" + ao menos 1 evidência | Implementa "nenhuma ocorrência suspeita é tratada como confirmada automaticamente". |
| Reincidência = 2 ou mais ocorrências **confirmadas** (não contestadas, não improcedentes) | Uma suspeita não confirmada nunca rotula uma pessoa como reincidente (view `person_stats`). |
| Upload direto navegador → Storage com URL assinada de uso único | Fotos esportivas passam de 4,5 MB, o limite de payload das funções da Vercel. O servidor escolhe o caminho; depois baixa o arquivo, confere a assinatura real (magic bytes), decodifica com `sharp`, calcula SHA-256 e só então registra. Se algo falhar, o objeto é apagado. |
| SHA-256 por foto, único por estúdio | Evita duplicidade no acervo e preserva a integridade das evidências. As colunas `phash` e `embedding_model` ficam prontas para a Etapa 3. |
| Auditoria por trigger registra **quais campos** mudaram, não os valores | Rastreabilidade com minimização de dados (LGPD). |
| Evidências e notificações sem política de DELETE | Preserva a cadeia de evidências. |
| Tabela `notifications` com `CHECK` de aprovação | É impossível um registro sair de rascunho sem `approved_by`/`approved_at`. O envio automático sem revisão humana fica bloqueado pelo próprio banco. |
| Next 16 com Cache Components | Os dados autenticados ficam sempre em `<Suspense>`; nada do usuário é cacheado no servidor. |
| Tema escuro, acento lime, números em mono | Linguagem próxima de software de edição fotográfica. Os gráficos usam uma cor de barra validada para contraste. |

## 3. Modelo relacional

```
studios 1─N studio_members N─1 auth.users 1─1 profiles
studios 1─N people ─┐
studios 1─N events ─┼─< incidents >─ photos (N─1 events)
                    │      │1
                    │      ├─N evidence
                    │      ├─N incident_status_history
                    │      └─N notifications N─1 templates
studios 1─N audit_logs
```

- `people`: nome, e-mail, @instagram, observações e status. Sem CPF. E-mail e @ são únicos por estúdio.
- `events`: nome, cidade, data, local, descrição e fotógrafo.
- `photos`: caminho privado, nome, tamanho, dimensões, referência na Foco Radical, `sha256`, `phash` (Etapa 3).
- `incidents`: pessoa, foto, evento, link, rede, datas, `purchase_status`, descrição, analista, `status`, `confirmed_at/by`, `closed_reason`.
- `evidence`: tipo (captura, URL, foto original, foto publicada, observação), arquivo **ou** URL **ou** nota, data de coleta, responsável e hash.
- `templates`: os três modelos do prompt já são criados para cada estúdio (Etapa 2 usa).
- `notifications`: rascunho → aprovada → enviada → entregue/falhou/respondida.
- `audit_logs`: insert/update/delete de todas as tabelas de negócio.

### Estados da ocorrência

```
nova → em_verificacao → confirmada → comunicacao_pendente → notificacao_enviada → regularizada → encerrada
  └→ encerrada   ↑ ↓ nova        ├→ contestada ←──────────────┤                 └→ contestada
                 └── contestada ─┘   (contestada → em_verificacao | regularizada | encerrada)
encerrada → em_verificacao (reabrir: perde a confirmação)
```
Confirmar, contestar, regularizar e encerrar exigem justificativa. Encerrar exige motivo (`regularizada`, `improcedente`, `sem_resposta`, `outro`).

## 4. Fluxos principais

1. **Registro:** publicação encontrada → "+ Registrar" → link, pessoa (ou "cadastrar nova pessoa"), evento, foto original → criada como *Nova*. O link vira evidência automaticamente.
2. **Verificação:** *Em verificação* → conferir a Foco Radical (também divergências de cadastro) → marcar a situação da aquisição → anexar captura → *Confirmada*, com justificativa e sob checklist.
3. **Comunicação (Etapa 2):** escolher modelo → preencher → **aprovar** → enviar via Resend → webhooks de entrega. No MVP, o envio manual pode ser registrado como *Notificação enviada*.
4. **Desfecho:** *Regularizada* (comprou), *Contestada* → reverificação, ou *Encerrada* com motivo.

## 5. Segurança e LGPD

- RLS em todas as tabelas; storage com política por diretório `{studio_id}/`; anônimos sem acesso.
- Arquivos privados; visualização só por URL assinada de 5 minutos.
- Uploads validados por tipo real, tamanho e decodificação; nome de arquivo saneado; caminho definido pelo servidor.
- Mensagem de login genérica (não revela se o e-mail existe); cadastro público desativado.
- Sem CPF; campo de retenção configurável por estúdio (a rotina automática de expurgo entra na Etapa 2).
- **Base legal sugerida** (validar com advogado): exercício regular de direitos (LGPD art. 7º, VI) e legítimo interesse (art. 7º, IX) na proteção de direitos autorais (Lei 9.610/98), com transparência: as mensagens identificam o fotógrafo, não simulam notificação oficial e oferecem canal de contestação.
- Credenciais só em variáveis de ambiente; nenhuma chave secreta no frontend.

## 6. Riscos e dependências

| Risco | Mitigação |
|---|---|
| Foco Radical sem API confirmada | Verificação manual com status explícito. A integração só entra se houver API ou permissão documentada. |
| Identificação errada de pessoa | Revisão humana obrigatória, contestação, motivo "improcedente" que não conta para reincidência. |
| E-mail percebido como intimidação/spam | Modelos transparentes, aprovação individual, domínio verificado no Resend (SPF/DKIM). |
| Coleta de prints do Instagram (termos de uso) | O sistema não faz scraping: só registra o que você coletou manualmente. |
| Etapa 3 (pHash/CLIP) com falsos positivos | Pontuação só como sugestão, sempre com revisão humana. Exige worker separado (Python/OpenCLIP + pgvector), fora da Vercel. |
| Limites de plano Supabase/Vercel | Uploads diretos ao storage; monitorar armazenamento conforme o acervo cresce. |

## 7. Roadmap

- **Etapa 1, MVP (feito):** tudo acima.
- **Etapa 2, Automação:** central de notificações (Resend + webhooks de entrega), editor de modelos, Prevenção (materiais personalizáveis), Relatórios, expurgo por retenção.
- **Etapa 3, Inteligência:** pHash + embeddings (OpenCLIP) num worker, `pgvector`, busca "envie uma imagem suspeita → candidatos com pontuação".
- **Etapa 4, SaaS:** convites e papéis, planos/assinaturas, identidade por estúdio.

## 8. Testes executados

- Migração aplicada no Postgres puro e na stack local do Supabase.
- SQL: transições inválidas, `UPDATE` direto de status bloqueado, requisitos de confirmação, duplicidade de e-mail, isolamento entre estúdios (tabelas e storage).
- E2E (Playwright) contra a build de produção: login (senha errada recusada), evento, upload de foto, duplicidade por SHA-256, pessoa (duplicidade por @ recusada), ocorrência, arquivo falso recusado, captura anexada, confirmação bloqueada sem verificação de compra, confirmação após revisão, painel e busca, telas no celular. Nenhum erro no console.
