-- Funções de trigger com SECURITY DEFINER não devem ser chamáveis pela API (/rest/v1/rpc).
-- Os triggers continuam funcionando: EXECUTE não é exigido para disparo de trigger.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.tg_audit() from public, anon, authenticated;
revoke execute on function public.tg_incident_initial_history() from public, anon, authenticated;
