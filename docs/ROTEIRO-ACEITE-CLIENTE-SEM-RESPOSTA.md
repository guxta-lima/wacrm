# Roteiro de aceite: "cliente sem resposta" (continuação da Fase 1)

> **Rascunho.** A versão válida, conferida contra o motor (gatilho do menu, blocos 31, 34 e 35 corrigidos), está no SavixFlow em `.dados/pacotes/WHATSAPP-FASE1/ROTEIRO-FASE1-ACEITE-SEM-RESPOSTA.md`.

Rascunho em 04/12/2026 para ser copiado para `.dados/pacotes/WHATSAPP-FASE1/ROTEIRO-FASE1-UM-NUMERO.md` no SavixFlow. Continua a numeração a partir do Bloco 28 e acrescenta o 8b. Quem executa é sempre o gestor, pelo celular dele. A linha **Código** é completada pelo agente do SavixFlow na cópia.

Base: `docs/ESPEC-CLIENTE-SEM-RESPOSTA.md` (seção 10) e o cruzamento `fase4-01-cruzamento-cliente-sem-resposta.md`.

**Entregas** (o bloco passa a valer quando a entrega é publicada na hml; antes dela, o resultado esperado é o defeito, e isso serve de prova):

| Entrega | Conteúdo |
|---|---|
| E1 | hotfix da escolha (IA não passa por cima do menu) + "não paguei" |
| E2 | máscara ampla antes da IA |
| E3 | tipos de mensagem: mídia guardada, reação sem resposta, sem texto → equipe |
| E4 | escolha digitada tolerante |
| E5 | limite de 2 reenvios, depois atendente |
| E6 | conferência dos casos de horário (testes automáticos, não celular) |
| E7 | número-resumo no Painel |

Onde aparece `[opção N]`, use o texto da opção N do menu de assuntos do motor, na ordem em que aparece no celular.

---

### Bloco 8b · [Empresa] Nota de voz não recebe o menu (S08b) · vale a partir de E3
- **Passo 0.** Finalizar a conversa anterior.
- **Mande:** uma nota de voz de uns 5 segundos ("teste de áudio").
- **Deve acontecer:** **nenhuma resposta automática**. O robô não manda o menu nem "sobre qual assunto é?".
- **Depois:** a conversa aparece em **"Aguardando equipe"** e o áudio **toca** na tela de atendimento.
- **Antes de E3 (defeito):** o robô responde com o menu de assuntos, e a tela mostra "[audio não suportado nesta versão]" sem o áudio.
- **Onde conferir:** Celular · SavixFlow → Atendimento → filtro "Aguardando equipe" → conversa · Auditoria → `mensagem recebida`.
- **Código:** —

### Bloco 28 · [Empresa] Reação 👍 não gera resposta (S28) · vale a partir de E3
- **Passo 0.** Finalizar a conversa anterior. Mande "oi" e espere a resposta do robô.
- **Mande:** reaja com 👍 à última mensagem do robô (pressionar a mensagem → 👍).
- **Deve acontecer:** **nenhuma mensagem do robô**. A reação aparece na mensagem, na tela, e não vira mensagem nova nem conta como não lida.
- **Antes de E3 (defeito):** o robô manda o menu de assuntos.
- **Onde conferir:** Celular · SavixFlow → Atendimento → conversa.
- **Código:** —

### Bloco 29 · [Empresa] Figurinha vai para a equipe (S29) · vale a partir de E3
- **Passo 0.** Finalizar a conversa anterior.
- **Mande:** uma figurinha qualquer.
- **Deve acontecer:** **nenhuma resposta automática**; a figurinha aparece como imagem na conversa, em "Aguardando equipe".
- **Antes de E3 (defeito):** o menu de assuntos.
- **Onde conferir:** Celular · SavixFlow → Atendimento.
- **Código:** —

### Bloco 30 · [Empresa] Vídeo e localização são guardados (S30) · vale a partir de E3
- **Passo 0.** Finalizar a conversa anterior.
- **Mande:** um vídeo curto **sem legenda**; depois, a sua localização atual (clipe → Localização).
- **Deve acontecer:** **nenhuma resposta automática** para os dois; o vídeo **toca** e a localização abre no mapa, na tela de atendimento.
- **Depois:**
  - mande um vídeo **com legenda** "olha o erro que aparece no sistema". A legenda de vídeo é tratada como texto e segue o fluxo normal;
  - mande uma **foto com a legenda "segue o comprovante"**: continua sendo tratada como **comprovante**, como hoje. A legenda de imagem ou documento é só observação.
- **Onde conferir:** Celular · SavixFlow → Atendimento.
- **Código:** —

### Bloco 31 · [Alfa] Escolha digitada com pontuação (S31) · vale a partir de E4
- **Passo 0.** Finalizar a conversa anterior. Mande "menu" e espere o menu de assuntos.
- **Mande:** "2)"
- **Deve acontecer:** **o robô segue a [opção 2]**, igual a tocar nela.
- **Depois:** repita com "opção 3" e depois com "#1". Cada um segue a opção do número.
- **Antes de E4 (defeito):** "Não entendi a opção".
- **Onde conferir:** Celular · Auditoria → `escolha de menu`.
- **Código:** —

### Bloco 32 · [Alfa] Escolha pelo nome da opção (S32) · vale a partir de E4
- **Passo 0.** Finalizar a conversa anterior. Mande "menu".
- **Mande:** o nome da [opção 2] **sem acento e em minúsculas** (por exemplo, "financeiro" para "Financeiro").
- **Deve acontecer:** **o robô segue a [opção 2]**.
- **Onde conferir:** Celular · Auditoria.
- **Código:** —

### Bloco 33 · [Alfa] Frase com número não é escolha (S33) · vale a partir de E4
- **Passo 0.** Finalizar a conversa anterior. Mande "menu".
- **Mande:** "quero a 2"
- **Deve acontecer:** **o robô não escolhe a opção 2 sozinho**; reenvia o menu ("Não entendi a opção" + menu). Não adivinhar é o comportamento certo.
- **Onde conferir:** Celular.
- **Código:** —

### Bloco 34 · [Delta] Limite de reenvio do menu (S34) · vale a partir de E5
- **Passo 0.** Finalizar a conversa anterior. Mande "menu".
- **Mande:** "99"; depois "abc"; depois "xyz".
- **Deve acontecer:** nas duas primeiras, o robô **reenvia o menu**. Na terceira, **para de reenviar** e avisa que um atendente vai continuar.
- **Depois:** a conversa aparece em **"Aguardando equipe"**, com o prazo correndo.
- **Antes de E5 (defeito):** "Não entendi a opção" a cada mensagem, sem fim.
- **Onde conferir:** Celular · SavixFlow → Atendimento · Auditoria → `encaminhamento`.
- **Código:** —

### Bloco 35 · [Delta] A IA não passa por cima da escolha (S35) · vale a partir de E1
- **Passo 0.** Finalizar a conversa anterior. Mande "menu".
- **Mande:** o número da opção de **um assunto** junto de uma palavra de **outro** assunto, como o defeito do Bloco 2 apareceu (o agente do SavixFlow fixa o texto exato na cópia).
- **Deve acontecer:** **vale a escolha do menu**, não o assunto que a IA classificaria.
- **Antes de E1 (defeito):** vai para o assunto da IA. É o defeito do Bloco 2.
- **Onde conferir:** Celular · Auditoria → `escolha de menu` × `ia`.
- **Código:** —

### Bloco 36 · [Empresa] "Ainda não paguei" não registra pagamento (S36) · vale a partir de E1
- **Passo 0.** Finalizar a conversa anterior. Tenha uma guia em aberto para a [Empresa].
- **Mande:** "ainda não paguei a guia"
- **Deve acontecer:** **nenhum registro de "já paguei"**; a guia continua em aberto e o robô trata como dúvida ou encaminha.
- **Depois:** mande "já paguei". Agora **registra** o pagamento informado (controle do caso positivo). Teste também "não consegui pagar" e "vou pagar amanhã": nenhum dos dois registra.
- **Antes de E1 (defeito):** "ainda não paguei" registra "já paguei".
- **Onde conferir:** SavixFlow → Guias → situação da guia · Auditoria.
- **Código:** —

### Bloco 37 · [Empresa] Dados pessoais mascarados antes da IA (S37) · vale a partir de E2
- **Passo 0.** Finalizar a conversa anterior.
- **Mande:** "meu cpf é 123.456.789-09, email teste@exemplo.com e telefone 15 99999-0000, preciso da segunda via"
- **Deve acontecer:** o robô responde normalmente pelo assunto. No registro da chamada à IA, **CPF, e-mail e telefone aparecem mascarados**.
- **Onde conferir:** Auditoria → `ia` (texto enviado) · log do servidor da hml.
- **Código:** —

### Bloco 38 · [Empresa] Mensagem repetida pela Meta (S38) · vale já
- Não depende do celular: a Meta reenvia o mesmo aviso quando a confirmação demora.
- **Deve acontecer:** **uma linha só** na conversa e **uma resposta só**.
- **Onde conferir:** teste automático do canal (gravação idempotente, `central.js:493`). Na Auditoria, nenhum evento duplicado com o mesmo id da Meta.
- **Código:** —

### Bloco 39 · Painel mostra quantos aguardam a equipe (S39) · vale a partir de E7
- **Passo 0.** Deixe ao menos uma conversa em "Aguardando equipe" (o Bloco 34 serve).
- **Faça:** abra o Painel como gestor.
- **Deve acontecer:** um número com **quantas conversas aguardam a equipe** e **quantas estão atrasadas**, batendo com os filtros do Atendimento.
- **Onde conferir:** SavixFlow → Painel × Atendimento → filtros.
- **Código:** —

---

**E6 (horário):** sem bloco de celular. Conferir os casos de `src/lib/automations/business-hours.test.ts` do CRM contra os testes do motor:
- dia útil dentro e fora da janela;
- sábado;
- feriado extra;
- 25/12;
- Carnaval, Sexta-feira Santa e Corpus Christi de 2026;
- fuso inválido → fechado.
