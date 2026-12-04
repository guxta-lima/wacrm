# Especificação: "cliente sem resposta" no Savix CRM

Atualizado em 04/12/2026, sobre o commit `3ac7be4`. Escrito para o agente do **SavixFlow** cruzar com o motor (`src/motor/engine.js`) ponto a ponto, sem precisar ler o código do CRM.

Cada regra traz o arquivo do CRM que a implementa e os testes que servem de critério de aceite. O CRM é TypeScript/Next.js com Supabase; aqui interessa o **comportamento**, não o código.

---

## 1. Ordem de decisão de uma mensagem recebida

Arquivo: `src/app/api/whatsapp/webhook/route.ts` (função `processMessage`). Testes: `route.test.ts`.

1. **Contato e conversa.** Acha ou cria o contato (pelo telefone ou BSUID) e a conversa. Se a conversa é nova, dispara o evento `conversation.created`.
2. **Reação** (👍 numa mensagem) não é mensagem nova. Grava no alvo e para por aqui: sem não-lida, sem robô.
3. **Gravação idempotente.** A Meta reenvia o mesmo webhook. Há um índice único (conversa, id da Meta); se a mensagem já existe, **para tudo**. É isso que impede responder duas vezes a mesma mensagem.
4. **Conversa atualizada:** contador de não lidas +1, última mensagem e horário.
5. **Fluxo em andamento** (menu esperando escolha): a mensagem vai primeiro para ele (seção 3). Se ele consumiu a mensagem, nada abaixo responde ao conteúdo.
6. **Automação esperando resposta** (passo "aguardar resposta"): retoma. Também conta como consumida.
7. **Automações por gatilho**, só se ninguém consumiu (seção 2): `new_message_received`, `keyword_match`, `first_inbound_message` e, para toque em botão ou lista, `interactive_reply`.
8. **IA**, somente se: ninguém consumiu **e** nenhuma automação de conteúdo casou **e** não é toque em botão **e** há texto (seção 5).
9. **"Quando nada responder"**, somente se: ninguém consumiu **e** nenhuma automação casou **e** a IA não respondeu **e** há texto ou toque (seção 4).
10. **Evento `message.received`** para integrações.

Princípio: **regras configuradas pelo escritório ganham da IA; a IA cobre o resto; o menu de reserva cobre o que a IA não cobriu.** Em nenhum caminho o cliente fica sem resposta, a não ser que um atendente já seja o dono da conversa.

## 2. Automações: prioridade e "parar na primeira"

Arquivo: `src/lib/automations/engine.ts` (`runAutomationsForTrigger`). Migração: `061_automation_priority_and_no_match_flow.sql`.

- Cada automação tem `priority` (inteiro 0–1000, padrão 100; **menor roda primeiro**; empate pela mais antiga) e `stop_on_match` (booleano).
- Para um gatilho, as automações ativas rodam em ordem de prioridade. Se uma **casa** e tem `stop_on_match`, as seguintes **não rodam**.
- Problema real que isso resolveu: "me manda a guia do imposto de renda" casava "imposto de renda" (Contábil) e "guia" (Fiscal), e o cliente recebia duas respostas. Com Guias em prioridade 20 e Contabilidade em 60, ambas parando, sai **uma** resposta.
- Palavra-chave tem três modos: `contains` (substring), `word` (palavra inteira; "k" não casa em "thanks") e `exact`.
- Prioridades usadas na réplica do atendimento Savix: Falar com atendente 10, Guias 20, Contrato social 30, Folha 40, Honorários/Financeiro 50, Contabilidade 60, Saudação 90. Todas param na primeira.

## 3. Menus: escolha digitada e o que fazer quando a resposta não serve

Arquivos: `src/lib/flows/engine.ts` (`matchTypedChoice`, `handleReplyForActiveRun`), `src/lib/flows/fallback.ts`, `src/lib/flows/timeout.ts`. Testes: `engine.test.ts`, bloco `matchTypedChoice`.

### 3.1 Escolha digitada (o defeito do bloco 2 da Fase 1)
Quando o menu enviado é de botões ou lista e o cliente **digita** em vez de tocar:

1. Normaliza o texto: remove acentos, põe em minúsculas, junta espaços e apara as pontas.
2. Aceita número, conforme a expressão `^(?:#|n[ºo°]?\s*|op(?:cao|tion)?\s*)?(\d{1,2})\s*[).:\-]?$`:
   - casa: `1`, `2)`, `3.`, `4:`, `5 -`, `#2`, `nº 2`, `no 2`, `opção 2`, `opcao 2`, `op 2`, `option 2`;
   - não casa: `2 por favor`, `quero a 2`. Nesses casos não chuta, cai na política da seção 3.2.
3. O número é a posição da opção na ordem em que aparece no menu (seções da lista em sequência), começando em 1. Número fora do intervalo não casa.
4. Senão, aceita o **título exato** da opção depois da mesma normalização ("financeiro" casa "Financeiro").
5. Resposta interativa (toque) tem precedência: se veio um toque, a escolha é o id tocado.

**A regra que resolve o defeito do SavixFlow:** a escolha do menu é decidida **antes** e **no lugar** de qualquer classificação por IA ou por palavra-chave. Uma mensagem consumida pelo menu nunca chega às automações nem à IA (passo 5 da seção 1).

### 3.2 Resposta que não serve (política por fluxo, `fallback_policy`)
| Campo | Padrão | Opções |
|---|---|---|
| `on_unknown_reply` | `reprompt` | `reprompt` (reenvia o menu), `handoff` (passa para atendente), `ignore` (a mensagem não é para o menu) |
| `max_reprompts` | 2 | reenvios antes de esgotar |
| `on_exhaust` | `handoff` | `handoff` ou `end` |
| `on_timeout_hours` | 24 | o menu sem resposta expira depois de N horas (verificação pelo cron a cada 60 s) |

`handoff` encerra o fluxo como "passado para humano" e põe a conversa em **pendente**, para aparecer para os atendentes.

## 4. "Quando nada responder" (`no_match`)

Arquivo: `src/lib/flows/engine.ts` (`startNoMatchFlow`).

- É um gatilho de fluxo. Roda o fluxo ativo **mais antigo** com `trigger_type = no_match`.
- Só roda nas condições do passo 9 da seção 1.
- **Não roda se a conversa tem atendente atribuído.** Um humano é o dono.
- Nunca lança erro para cima: uma falha aqui não pode derrubar o recebimento.
- Na réplica Savix, o fluxo manda o menu de 7 assuntos. Assim, "oi, tudo bem?" ou uma frase que nenhuma regra entende recebe o menu, e não silêncio.

## 5. IA respondendo

Arquivos: `src/lib/ai/auto-reply.ts`, `generate.ts`, `handoff.ts`.

A IA **não** responde quando:
- a resposta automática está desligada na conta;
- a conversa tem **atendente atribuído**;
- a IA já passou esta conversa para humano (`ai_autoreply_disabled`);
- a conversa atingiu o limite de respostas da IA (`auto_reply_max_per_conversation`; o contador é reservado de forma atômica);
- a conta passou do limite de chamadas por minuto (protege a cota da chave).

Quando responde:
- mostra "digitando…" e marca a mensagem como lida;
- busca trechos na base de conhecimento da conta e gera a resposta;
- se o modelo devolve o marcador de passagem para humano, **não envia** o texto. Ela grava um resumo para o atendente, desliga a IA naquela conversa e atribui ao atendente configurado; sem atendente configurado, fica na fila de todos.

Diferença importante para o desenho do SavixFlow: a IA do CRM **responde em texto livre**; a Savix IA só classifica. A regra que o agente do SavixFlow propôs (responder só a partir de base aprovada, nunca falar de valor, guia ou pagamento, e mascarar dados antes) é **mais restritiva** e deve prevalecer.

## 6. Horário de atendimento

Arquivos: `src/lib/automations/business-hours.ts`, `time-of-day.ts`. Testes: `business-hours.test.ts`.

- A condição `business_hours` é verdadeira quando o escritório está **aberto**:
  - dia da semana aberto (ISO 1 = seg … 7 = dom; padrão seg a sex);
  - **e** não é feriado extra (lista de datas);
  - **e** não é feriado nacional, se a opção estiver ligada;
  - **e** está dentro da janela "HH:mm-HH:mm". A janela pode virar a meia-noite (22:00-06:00).
- Avaliada no fuso da condição. **Fuso ausente ou inválido = fechado** (falha segura).
- Feriados nacionais calculados: fixos (1/1, 21/4, 1/5, 7/9, 12/10, 2/11, 15/11, 20/11, 25/12) e móveis a partir da Páscoa (Carnaval segunda e terça, Sexta-feira Santa, Corpus Christi).
- Feriados extras aceitam "25/12/2026" ou "2026-12-25".
- O SavixFlow já tem calendário próprio (nacionais, SP e Itapetininga). **O calendário do SavixFlow deve ser a fonte**; esta regra serve como conferência dos testes.

## 7. Passagem para atendente e fila

- A conversa tem `assigned_agent_id`. Com atendente atribuído, IA e "quando nada responder" ficam quietos. As automações e menus por palavra-chave **continuam** rodando: na réplica, quem atribui a conversa é a própria automação de assunto.
- Formas de passar: passo `assign_conversation` de automação; `handoff` do menu (põe em pendente); passagem pela IA (atribui ao atendente configurado ou deixa na fila).
- O gatilho `conversation_assigned` existe nas automações; ainda **não existe evento externo** de atribuição (ponto b6 da conversa entre os agentes).
- Caixa de entrada: lista por última mensagem, contador de não lidas por conversa e atualização em tempo real. **Não há** painel de "aguardando resposta há X minutos", nem escalonamento por prazo. Nisso o SavixFlow (responsável → substituto → gestor, `PRAZO_ENC`) está à frente.

## 8. Tipos de mensagem recebidos

Arquivo: `route.ts` (`parseMessageContent`), `src/lib/whatsapp/mirror-inbound-media.ts`.

| Tipo da Meta | O que o CRM faz |
|---|---|
| text | grava e segue a ordem da seção 1 |
| image, video, document, **audio** | grava; baixa a mídia da Meta e guarda cópia própria (a URL da Meta expira); a legenda vira texto |
| sticker | grava como imagem |
| location | grava como localização |
| interactive (lista/botão) e button (resposta rápida de modelo) | grava como interativo; o id tocado vai para menus e automações |
| reaction | grava no alvo; não é mensagem nova (seção 1, passo 2) |
| tipo desconhecido ou `unsupported` | grava como texto com o motivo da Meta, para não sumir |

**Nada é descartado em silêncio:** todo tipo vira uma linha na conversa e aparece para o atendente. Áudio e vídeo **não são transcritos**. Como não têm texto, não acionam IA nem "quando nada responder"; ficam na caixa de entrada para o atendente. Esse é o comportamento mínimo que o agente do SavixFlow propôs no item b2.

## 9. O que o CRM NÃO resolve (e o SavixFlow precisa decidir)

- Medição do motivo real do "sem resposta": falha do robô, ninguém assume ou atendimento pelo celular fora do sistema.
- Alerta de conversa parada e escalonamento por prazo (o SavixFlow já tem).
- Trava de envio fora da produção (o CRM depende do modo de desenvolvimento da Meta).
- Transcrição de áudio.

## 10. Critérios de aceite sugeridos (testados ao vivo no CRM em 03 e 04/12/2026)

| Mensagem do cliente | Esperado |
|---|---|
| "me manda a guia do imposto de renda" | **uma** resposta (Fiscal) |
| "faturamento" / "fatura" | Contábil / Financeiro |
| "menu" e depois "1" digitado | menu, depois a opção 1 |
| "menu" e depois "opção 2" ou "Financeiro" | a opção correspondente |
| "menu" e depois "quero a 2" | reenvio do menu (até 2 vezes), depois atendente |
| frase sem regra ("vou contratar uma pessoa") | resposta da IA ou, sem IA, o menu de reserva |
| qualquer texto numa conversa já atribuída | nenhuma resposta automática; aparece para o atendente |
| nota de voz | grava e toca na conversa; nenhum robô responde |
| o mesmo webhook da Meta entregue duas vezes | uma linha só, uma resposta só |
