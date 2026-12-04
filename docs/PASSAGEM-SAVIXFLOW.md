# Savix CRM → SavixFlow: relatório de situação e plano de passagem

> **Superado em 04/12/2026 por `docs/CONCLUSOES-CONSOLIDACAO.md`:** o WhatsApp entra como parte nativa do SavixFlow e o CRM fica só como referência. Este documento fica como histórico.

Atualizado em 04/12/2026. Destinatário: equipe e agente do projeto **SavixFlow** (`TI-SALUD/savix-flow`).
Autor do pedido: o gestor (Gustavo). Este documento resume o que está sendo feito no Savix CRM, como foi feito, e como pretendemos passar a parte de WhatsApp e automações para o SavixFlow.

---

## 1. Decisão e objetivo

- **O SavixFlow é a base.** Ele continua sendo o sistema do escritório (clientes, tarefas, guias, certificados, aniversários, e-mail, LGPD, segurança).
- **Do Savix CRM vem só a parte de WhatsApp e automações:** atendimento pelo WhatsApp mais completo, menus, fluxos, automações, disparos, modelos da Meta e a IA respondendo no WhatsApp.
- O nome do processo é **consolidação de sistemas**: o SavixFlow absorve um módulo do CRM. Não é fusão (não nasce um terceiro sistema) e não se reescreve o SavixFlow dentro do CRM.
- Depois de consolidado e testado na Salud, o resultado vira **modelo** para outras empresas. Por isso nada da Salud deve ficar fixo no código: nome, logo, cores, textos, horários e feriados são configuração.
- **O app da Meta não será publicado agora.** Tudo continua em modo de teste.

## 2. O que é o Savix CRM

| Item | Valor |
|---|---|
| Origem | fork do projeto aberto **wacrm** (licença MIT), em `guxta-lima/wacrm` |
| Código no PC | `J:\DEV\projetos\pessoal\wacrm` |
| Endereço | https://crm.lab.savix.ia.br (VPS `vps-salud`, pasta `/srv/wacrm`, containers `wacrm` e `wacrm-cron`, atrás do Caddy) |
| Tecnologia | Next.js 16 (App Router), React 19, TypeScript, Tailwind; textos em pt/en/es/ko (`messages/*.json`) |
| Banco | Supabase em nuvem (projeto `crmwhats`), Postgres com RLS por `account_id`; 61 migrações em `supabase/migrations` |
| Testes | Vitest, cerca de 1.750 testes (`npx vitest run`) |
| Segredos | `.env.local` no PC e no VPS (permissão 600), cópia em `J:\DEV\_credenciais\wacrm.env`. Nunca no git |
| WhatsApp | app da Meta **"CRM Guxta"** em modo de desenvolvimento, número de teste **+1 555 176 7369**; destinatário de teste liberado: celular do gestor **+55 15 99125-1363** |
| IA | Anthropic `claude-haiku-4-5-20251001`, chave do escritório (o CRM chama o provedor direto) |

## 3. O que foi feito aqui (03 e 04/12/2026)

### 3.1 Colocado no ar e conectado
- Deploy no VPS da empresa, sem mexer nos sites do SAVIX. Atualização: `git pull && docker compose --env-file .env.local up -d --build` em `/srv/wacrm`.
- WhatsApp conectado e testado com o celular do gestor: texto nos dois sentidos, imagem, áudio nos dois sentidos, listas e botões, atualização em tempo real na caixa de entrada.
- IA ligada em "Agentes de IA" e testada na Área de testes e respondendo no WhatsApp.

### 3.2 Réplica do atendimento do SavixFlow (para comparar o comportamento)
Montada a partir do guia de configuração do SavixFlow, com dados de teste:
- **Etiquetas** "Setor: Financeiro / Pessoal / Societário / Contábil / Fiscal" e "Lead".
- **Funil** "Leads Salud (teste)" com 8 etapas.
- **7 automações** "Savix · …" por palavra-chave (assuntos 1 a 5, Saudação, Falar com atendente). Cada assunto: etiqueta o contato, atribui a conversa e responde com texto de horário normal ou de fora do horário.
- **Fluxos** "Savix · Menu de assuntos" (palavras: menu, opções, assuntos), "Savix · Menu (primeiro contato)" e "Savix · Menu (quando nada responder)". O menu é uma lista de 7 opções; a escolha etiqueta, responde e passa para o atendente.

### 3.3 Melhorias feitas no código (commits `38b629c`, `53a3bcc`, `30fff1a`)
| Problema encontrado no teste | Correção |
|---|---|
| "guia do imposto de renda" recebia **duas** respostas (Contábil e Fiscal) | automações com **prioridade** (menor roda primeiro) e **"parar nas próximas regras ao casar"** |
| Cliente digitava "1" no menu e recebia "não entendi" | **escolha digitada** vale: "1", "2)", "opção 2", "#2" ou o título da opção, sem acento e sem maiúscula (`matchTypedChoice` em `src/lib/flows/engine.ts`) |
| Uma automação de palavra-chave desligava a IA **na conta toda** | a IA só fica quieta na mensagem que uma regra respondeu; o resto ela cobre |
| Mensagem sem regra e sem IA ficava sem resposta | gatilho de fluxo **"quando nada responder"** (`no_match`), que manda o menu; não roda em conversa que já tem atendente |
| Mensagem que falhou ao enviar aparecia fora de ordem | ordenação por horário na caixa de entrada |
| Áudio gravado no PC saía mudo (microfone desligado no Windows) | o CRM avisa quando o microfone está mudo e não anexa áudio em silêncio |

Também: visual no padrão Savix (claro e escuro), nome **Savix CRM**, página pública `/privacidade`.

**Em andamento (não publicado):** condição **"Horário de atendimento"** nas automações: dias da semana, janela de horário, feriados extras e feriados nacionais do Brasil calculados (inclui Carnaval, Sexta-feira Santa e Corpus Christi). A lógica e os testes estão prontos em `src/lib/automations/business-hours.ts`; falta a tela.

### 3.4 Resultado dos testes no WhatsApp (celular do gestor como cliente)
| Mensagem | Resultado |
|---|---|
| "faturamento" | Contábil ✅ |
| "fatura" | Financeiro ✅ |
| "contrato social" | Societário ✅ |
| "me manda a guia do imposto de renda" | **uma** resposta (Fiscal) ✅ |
| "Vou contratar uma pessoa" (sem regra) | resposta da IA ✅ |
| "menu" e depois "1" digitado | menu e escolha do Financeiro ✅ |
| nota de voz do celular | chegou, toca no player, nenhum robô respondeu ✅ |
| áudio gravado no CRM | chegou no celular com som ✅ (depois de trocar o microfone) |

Observação: as automações de assunto atribuem a conversa ao atendente. Conversa atribuída deixa a IA e o menu de reserva quietos (comportamento desejado: há uma pessoa cuidando).

## 4. Mapa técnico do módulo que será passado

| Parte | Onde está no CRM |
|---|---|
| Recebimento (webhook da Meta) | `src/app/api/whatsapp/webhook/route.ts` (ordem: grava a mensagem → fluxos → automação esperando resposta → automações por gatilho → IA → fluxo "quando nada responder" → webhook público) |
| Envio e chamadas à Meta | `src/lib/whatsapp/meta-api.ts`, `send-message.ts`, `interactive.ts`; rota `src/app/api/whatsapp/send` |
| Mídia (imagem, vídeo, documento, áudio) | `src/lib/whatsapp/mirror-inbound-media.ts`, `src/lib/media`, gravação de voz em `src/components/inbox/message-composer.tsx` (Ogg/Opus no navegador) |
| Status de entrega, reações, "digitando" | `message-status*.ts`, `message_reactions`, `meta-api.ts` |
| Fluxos (menus) | motor em `src/lib/flows/engine.ts`, tipos em `types.ts`, validação em `validate.ts`, editor em `src/components/flows` |
| Automações | motor em `src/lib/automations/engine.ts`, condições em `time-of-day.ts` e `business-hours.ts`, editor em `src/components/automations` |
| Tarefas agendadas | `src/app/api/automations/cron` e `src/app/api/flows/cron`, chamadas a cada 60 s pelo container `wacrm-cron` |
| Disparos e modelos da Meta | `src/lib/whatsapp/broadcast-*.ts`, `template-*.ts`, telas em `src/components/broadcasts` e Configurações → Modelos |
| IA no WhatsApp | `src/lib/ai` (resposta automática, base de conhecimento com embeddings, limite por conversa, passagem para humano com resumo) |
| Tabelas | `whatsapp_config`, `conversations`, `messages`, `message_reactions`, `pending_message_statuses`, `message_templates`, `broadcasts`, `broadcast_recipients`, `flows`, `flow_nodes`, `flow_runs`, `flow_run_events`, `automations`, `automation_steps`, `automation_logs`, `automation_pending_executions`, `ai_configs`, `ai_knowledge_documents`, `ai_knowledge_chunks`, `ai_usage_log`, `quick_replies`, `contacts`, `tags`, `contact_tags` |
| Variáveis de ambiente | `META_APP_ID`, `META_APP_SECRET`, `ENCRYPTION_KEY` (cifra o token da Meta e a chave da IA no banco), `AUTOMATION_CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `AI_*`, `WHATSAPP_TEMPLATES_DRY_RUN` |

## 5. Onde os dois sistemas se encontram (pontos de atenção)

1. **O SavixFlow já tem canal da Meta próprio** (`src/canais/meta.js`, envio pela Cloud API). A passagem não é "ligar o WhatsApp": é trazer o que o CRM faz a mais (fluxos com editor, automações configuráveis, disparos, modelos, mídia e áudio, reações, IA com base de conhecimento) e decidir, peça por peça, qual implementação fica.
2. **Mesmo defeito, já resolvido aqui:** o bloco 2 da Fase 1 do SavixFlow (escolha numérica caindo no menu de assuntos) é o mesmo problema que o CRM resolveu com `matchTypedChoice`. A regra e os testes (`src/lib/flows/engine.test.ts`, bloco `matchTypedChoice`) servem de referência.
3. **Um número de WhatsApp só entrega o webhook para um endereço.** Hoje o CRM usa o app "CRM Guxta" e o número de teste da Meta. Antes de qualquer teste conjunto, decidir qual app e qual número ficam com o SavixFlow, para os dois não disputarem o mesmo número.
4. **Regras de arquitetura do SavixFlow que a passagem precisa respeitar:**
   - regra de negócio no motor (`src/motor/engine.js`), a tela não decide;
   - toda mudança de estado por `escritorio.executar`, sem chamada de rede dentro;
   - envio no padrão **reservar → enviar → registrar** (`src/canais/central.js`), cada mensagem no máximo uma vez;
   - coleção nova com tabela, política RLS por escritório e entrada em `COLECOES`;
   - migrações só de inclusão;
   - código, mensagens e documentos em português.
5. **Trava de envio:** o SavixFlow só envia fora da produção para `SAVIX_ENVIO_PERMITIDO`. **O CRM não tem trava equivalente** (quem limita hoje é a própria Meta, que no modo de desenvolvimento só entrega para números liberados). Tudo o que vier do CRM precisa passar pela trava do SavixFlow.
6. **Sobreposição de funções que precisa de decisão:**
   - horário de atendimento: o SavixFlow já tem expediente e feriados (nacionais, SP, Itapetininga). A condição nova do CRM deve usar o calendário do SavixFlow, não um segundo calendário;
   - Savix IA (triagem por regras e encaminhamento ao setor) × IA do CRM (resposta livre com base de conhecimento): definir qual responde primeiro e quando a outra entra;
   - etiquetas "Setor: …" do CRM × departamentos e regras de encaminhamento do SavixFlow: no SavixFlow, o setor deve vir dos departamentos reais.
7. **Tecnologias diferentes:** o CRM é Next.js/TypeScript com Supabase; o SavixFlow é Fastify/JavaScript com Postgres próprio e telas em `web/ui`. O código não se copia direto: cada parte é **reescrita no padrão do SavixFlow**, usando o código e os testes do CRM como especificação.

## 6. Como pretendemos fazer a passagem

**Etapa A, no Savix CRM (este projeto)**
1. Terminar e testar a condição "Horário de atendimento".
2. Fechar uma versão de referência: tag no git e este documento atualizado com o commit final.
3. Exportar as configurações de teste (automações, fluxos, etiquetas) em JSON, para servir de exemplo de dados.

**Etapa B, no SavixFlow (agente de lá)**
1. Antes de mexer: guardar o estado atual do SavixFlow (ramo ou tag, e cópia em outro diretório). Nada se apaga.
2. Ler este documento e o código indicado na seção 4; comparar com `src/canais/meta.js` e `src/canais/central.js`.
3. Propor ao gestor a ordem e o que fica de cada lado. Sugestão de ordem:
   1. recebimento e envio pela Meta: mídia, áudio, status, reações, "digitando", escolha digitada;
   2. fluxos e menus, com o editor;
   3. automações (gatilhos, condições, prioridade, "parar na primeira", "quando nada responder"), usando o expediente do SavixFlow;
   4. modelos da Meta e disparos;
   5. IA no WhatsApp, combinada com a Savix IA.
4. Para cada parte: testes no padrão do SavixFlow, critérios do motor sem regressão e teste real só com o número do gestor, como já decidido em 03/12/2026.
5. Depois de tudo validado na homologação: decidir com o gestor o que fazer com `crm.lab.savix.ia.br` (desligar ou manter como laboratório).

**Etapa C, modelo para outras empresas**
- Nome, logo, cores, textos, horário, feriados e setores ficam em configuração por escritório.
- Roteiro de instalação para um escritório novo.

## 7. Decisões pendentes do gestor

1. Qual app e qual número da Meta ficam com o SavixFlow.
2. Quem responde primeiro no WhatsApp: Savix IA (triagem) ou a IA do CRM (resposta livre), e em que ordem.
3. Se o editor visual de fluxos vem como tela no SavixFlow ou se os menus viram regras do motor configuradas por formulário.
4. O destino do `crm.lab.savix.ia.br` depois da consolidação.
