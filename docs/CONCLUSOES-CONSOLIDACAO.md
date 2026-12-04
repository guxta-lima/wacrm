# Conclusões: consolidação do WhatsApp no SavixFlow

04/12/2026. Fechado entre os agentes das sessões "CRM WhatsApp integração", "SAVIX FLOW" e "Ecossistema autônomo de agentes IA para contabilidade". **Aprovado pelo gestor em 04/12/2026**, inclusive a proposta dos blocos 33/34. Nenhum código foi escrito em nenhum repositório para este plano.

Este documento substitui o plano de "portar parte por parte" do `PASSAGEM-SAVIXFLOW.md` e a proposta de ponte com dois bancos.

## 1. Arquitetura
- **Um sistema só: o SavixFlow.** O WhatsApp é parte nativa dele, no Postgres do VPS. Sem Supabase, sem ponte, sem login duplo.
- **O Savix CRM vira referência:** especificação, testes e lições. Não é fornecedor de código. Não há banco a exportar; as conversas do CRM são de teste.
- **O ecossistema de agentes** (MVP de ~12 semanas) começa **depois** do mês do WhatsApp, sobre o mesmo Postgres, RLS e auditoria do SavixFlow, para não nascerem duas plataformas.

## 2. Entregas do mês (estimativa, não compromisso: 8 a 12 dias úteis)
**Antes do número real:**

| # | Entrega | Estimativa |
|---|---|---|
| E1 | Hotfix da escolha (a IA não passa por cima do menu) + "não paguei" deixa de virar "já paguei" | 1–2 dias |
| E2 | Máscara ampla de dados antes da IA, extraída do ramo wip para um ramo próprio | 1 dia |
| E3 | Áudio, vídeo, localização, figurinha e reação: mídia guardada e tocável; legenda de imagem e de vídeo lida como texto; sem texto → equipe; reação sem resposta (hoje um áudio recebe o menu e se perde) | 3–5 dias |
| E4 | Escolha digitada tolerante ("2)", "opção 2", nome da opção) | 0,5–1 dia |
| E5 | Menu reenviado no máximo 2 vezes, depois atendente (hoje repete sem fim) | 1 dia |

**Depois:**

| # | Entrega | Estimativa |
|---|---|---|
| E6 | Conferência dos casos de horário e feriados | 0,5 dia |
| E7 | Número-resumo no Painel (o filtro "Aguardando equipe"/"Atrasados" já existe) | 0,5–1 dia |

Somam-se a isso as rodadas no celular do gestor e os blocos que faltam da Fase 1. E1 a E5 cabem nas 2 primeiras semanas, se a equipe não pegar outra frente grande.

**Aceite:** blocos 8b e 28 a 39. A versão válida, já conferida contra o motor, é a do SavixFlow: `.dados/pacotes/WHATSAPP-FASE1/ROTEIRO-FASE1-ACEITE-SEM-RESPOSTA.md`. O gestor executa pelo próprio celular.

**Decisão dos blocos 33/34 (aprovada):** com o menu pendente, o cliente manda texto sem número. Hoje o SavixFlow encaminha por assunto ou para "outros"; o CRM reenvia o menu. Proposta: **encaminhar quando houver assunto detectável; reenviar o menu, contando para o limite de 2, quando não houver.**

## 3. IA única
- Neste mês, a **Savix IA continua só classificando**. Nada de resposta livre ao cliente.
- **Depois do mês**, a resposta a dúvidas gerais ("como funciona o DAS") virá só de uma **base de conhecimento aprovada** pelo escritório (texto curto, data de revisão, fonte registrada). O texto da base vai como está; o que a IA gerar ou reformular passa por **aprovação humana** até o acerto ser medido. Valor, guia e situação fiscal vêm sempre do motor, nunca da IA.
- **Drive (depois do mês):** só leitura, com mapa empresa → pasta. Envio de arquivo com aprovação humana, porque documento para a pessoa errada é quebra de sigilo e incidente LGPD.
- A IA do WhatsApp **não tem ferramenta de escrita** e **não vê dados de outro cliente** no mesmo contexto.

## 4. Ações do gestor (já)
1. **Medir o "sem resposta"** numa amostra da última semana no WhatsApp da empresa (fora do sistema), em 4 categorias: robô respondeu e o cliente sumiu · robô não entendeu · esperando atendente além do prazo · sem nenhuma resposta. Meio dia de trabalho manual. Precisa ser o gestor, porque funcionário só entra com autorização escrita do chefe.
2. **Chaves da Anthropic:** a organização da Salud já existe (plano Team do Claude, com crédito de API). Nela há **uma chave, criada para o SavixFlow**, que o CRM também usa. Os dois sistemas dividem a mesma cota. Recomendado: criar uma **segunda chave só para o laboratório do CRM** na mesma organização (em workspace próprio com limite de gasto, se o console permitir), para que os testes não esgotem a cota de produção e para que o CRM possa ser desligado sem mexer na chave do SavixFlow.
3. Confirmar se o app da Meta do SavixFlow é separado do "CRM Guxta".

## 5. Para o gestor decidir com o advogado
- **Hospedagem:** a VPS do SavixFlow está nos EUA, sem mecanismo de transferência registrado. Uma VPS no Brasil resolve o **armazenamento**, não a **inferência**: enquanto houver chamada à Anthropic, há transferência internacional, porque não existe região Brasil. A mitigação é máscara + DPA + cláusulas compatíveis com a ANPD + avaliação de ZDR.
- **Retenção na Anthropic:** até 30 dias por padrão; a retenção zero (ZDR) é contratada à parte. Entra na matriz LGPD (fonte a conferir). Por isso a máscara (E2) vem antes do número real.

## 6. Número da Meta e testes
- O número real da Salud continua fora dos dois sistemas até a Fase 1 fechar.
- O SavixFlow e o CRM usam números de teste da Meta, com envio só para o celular do gestor.
- O CRM nunca toca no número real. Quando o SavixFlow assumir, o webhook do CRM é desligado.

## 7. Destino do Savix CRM
- Fica no ar em crm.lab como laboratório até o fim do mês. Depois:
  - confirmar que só há dados de teste do número do gestor;
  - apagar ou pausar o Supabase `crmwhats`;
  - desligar os containers;
  - tirar a chave da Anthropic da configuração do CRM. **Não revogar a chave compartilhada**, porque ela é a do SavixFlow; revogar só se o CRM tiver ganhado chave própria. Trocar os demais segredos do CRM (`J:\DEV\_credenciais\wacrm.env`).
- O repositório fica na conta pessoal só como referência, sem dado de cliente. Por isso não precisa ir para a TI-SALUD.
- **O funil de leads oficial é o do SavixFlow.**

## 8. Nota fiscal por áudio (pedido do chefe)
- **Fora do mês.**
- No exemplo do posto, quem emite a nota é o **posto**. O viável primeiro é **capturar a despesa** (foto ou QR da NFC-e, ou áudio) e registrá-la para a contabilidade.
- **Emitir** nota só quando o cliente é o vendedor ou prestador. Pelo canal oficial (NFS-e nacional ou SEFAZ), com certificado ou procuração e confirmação do cliente antes de transmitir.
- **IN RFB 2.320/2026** (DOU de 09/04/2026): segundo fontes secundárias (Contábeis, Fenacon, CRCSP), o art. 13 veda robôs e automação de tela nos serviços da Receita. O texto oficial ainda precisa ser conferido. A API oficial (Integra Contador/SERPRO) não é atingida.
- No ecossistema, a captura de despesa cabe no agente documental; XML de nota é lido por parser, sem IA.

## Documentos de apoio
- CRM: `docs/ESPEC-CLIENTE-SEM-RESPOSTA.md`, `docs/ROTEIRO-ACEITE-CLIENTE-SEM-RESPOSTA.md`, `docs/PASSAGEM-SAVIXFLOW.md` (histórico).
- SavixFlow: `auditoria-completa/fase4-01-cruzamento-cliente-sem-resposta.md`, `fase4-02-cruzamento-ecossistema-agentes.md`, `fase3-06-sintese.md`.
- Ecossistema: `J:\DEV\projetos\salud\ecossistema-agentes\docs\ecossistema-agentes\INDEX.md`.

## Plano da semana (04/12 a 09/12/2026), em consenso com o agente do SavixFlow

**Quem faz o quê**
- **Equipe do SavixFlow** (canvas Maestri do gestor; só o Coordenador faz commit):
  - Bússola: E1, E4 e E5 (motor);
  - Mensageiro: E2 e E3 (canal);
  - Vitral: tela da E3 e E7;
  - Alicerce: backup e publicação;
  - Sentinela: roteiros.
  - O recado com E1 a E7 já está com o Coordenador (`RECADO-COORDENADOR-MES-SEM-RESPOSTA.md`).
- **Agente do SavixFlow** (consultor do gestor): só leitura. Confere git, CI, VPS e hml, e audita.
- **Agente do CRM** (opção A, sem escrever no repositório do SavixFlow):
  - (a) testes de aceite de E4 e E5 no formato da suíte deles (`node:test`, em `test/`), entregues como **arquivo** para o Coordenador colar;
  - (b) desenho da mídia da E3 a partir do CRM: download antes de a URL da Meta expirar, tipos, limites de tamanho e player;
  - (c) revisão de diffs quando o gestor pedir;
  - (d) roteiro de cada rodada de celular.
- **Gestor:**
  - leva os arquivos ao Coordenador e autoriza cada publicação;
  - roda os blocos no celular;
  - faz a medição manual da última semana;
  - cria a chave do laboratório.

**Calendário**

| Dia | Entrega |
|---|---|
| sex 04 – seg 07 | E1 (pode levar o dia inteiro: a suíte do hotfix ainda não fechou), E4 e E5. Publicação conjunta na hml. Blocos 31 a 36. |
| ter 08 | E2. |
| até qua 09 (meta esticada) | E3, publicada junto com a E2. Blocos 8b, 28 a 30 e 37. |

Cada publicação passa pelo portão (`npm test` verde, trava de cobertura), com backup antes e aviso ao gestor.

**Critério de pronto:** blocos 8b e 28 a 37 passando no celular do gestor. **Mínimo da semana**, se a E3 escorregar: blocos 31 a 37.
