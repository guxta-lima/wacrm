# E3: tipos de mensagem do WhatsApp no SavixFlow (desenho a partir do Savix CRM)

04/12/2026. Para o Mensageiro (canal), a Bússola (motor) e o Vitral (tela), via Coordenador. Lido sobre o `main` publicado (bd7cdd0) + hotfix 844eed9, só leitura. É **desenho**, não código: cada regra diz o que o CRM faz e por quê.

## 1. Ponto de partida (o que o SavixFlow já tem e serve)
- `central.js` `baixarMidiaWA` (~618) já faz o download certo:
  - id da mídia validado;
  - URL conferida (`urlMidiaMeta`);
  - token só para a Meta, **sem seguir redirecionamento**;
  - tempo-limite de 60 s e limite de 15 MB;
  - grava com `salvarArquivo`, com hash e origem.

  **Reaproveitar, não reescrever.**
- O download acontece **antes** de `escritorio.executar` (sem rede dentro), e `anexoSemEvento` limpa o arquivo se o titular foi anonimizado no meio. Manter.
- O defeito está só em `meta.js` `normalizar` (~98-104):
  - lê apenas text, interactive, button, document e image;
  - o resto vira o texto `[<tipo> não suportado nesta versão]`, sem mídia, cai em "desconhecido" e recebe o menu;
  - a legenda (`caption`) de imagem e documento é ignorada.
- No motor, `receberMensagem` trata **qualquer** `ev.anexo` como intenção `comprovante`. Uma nota de voz não pode virar comprovante.

## 2. Regras de entrada por tipo (o que `normalizar` deve produzir)

| Tipo da Meta | Campo no webhook | Evento normalizado | Motor |
|---|---|---|---|
| `text` | `text.body` | `texto` | como hoje |
| `image`, `document` | `id`, `mime_type`, `filename`, **`caption`** | `anexo {tipo, midiaId, mime, nome, legenda}` | **sempre `comprovante`, como hoje**, com ou sem legenda. A legenda fica guardada como observação ("segue o comprovante", "paguei"); **não** vai para `classificar()`, senão a foto do comprovante cai em "desconhecido" e recebe o menu |
| `audio` | `id`, `mime_type` (`audio/ogg; codecs=opus` na nota de voz), `voice: true` | `anexo {tipo:'audio', ...}`, sem texto | **sem texto → equipe**, sem menu e sem IA |
| `video` | `id`, `mime_type`, **`caption`** | `anexo {tipo:'video'}` + `texto = caption` | sem legenda → equipe; com legenda → fluxo normal |
| `sticker` | `id`, `mime_type` (`image/webp`), `animated` | `anexo {tipo:'figurinha'}` | → equipe (aparece como imagem) |
| `location` | `latitude`, `longitude`, `name`, `address` | `local {lat, lng, nome, endereco}`, sem texto | → equipe; a tela mostra link para o mapa |
| `contacts` (cartão) | `contacts[]` | `cartao` (nome + telefones) | → equipe |
| `reaction` | `message_id` (alvo), `emoji` (`""` = reação removida) | **não é mensagem nova** | grava no alvo; **não chama `receberMensagem`**, não conta como não lida, sem resposta |
| `unsupported` / outro | `errors[]` | texto curto com o tipo e o motivo da Meta | → equipe, sem menu (registra para não sumir) |

**Regra do motor (Bússola):** separar "comprovante" de "mídia sem texto":
- `anexo` de **imagem ou documento**, com ou sem legenda → `comprovante` (como hoje). A legenda é observação, não intenção;
- áudio, vídeo, figurinha, local, cartão e tipo desconhecido **sem texto** → encaminhar à equipe:
  - com o assunto da conversa, se houver;
  - senão, a regra "outros" ou o número com assunto (`assuntoDoNumero`);
  - **nunca** `perguntarAssunto` e **nunca** IA (não há texto para ela).
- A resposta ao cliente é a de sempre do encaminhamento ("Encaminhei para…" ou fora do horário), **uma vez só**. Uma segunda mídia na mesma conversa já encaminhada não gera nova resposta: `mensagemEmEspera` já cobre.

## 3. Download e armazenamento (Mensageiro)
- **Quando:** na chegada do webhook. A URL que a Meta devolve no `GET /{media-id}` dura poucos minutos, e a Meta apaga a mídia em cerca de 30 dias. O CRM espelha tudo na chegada exatamente por isso (`src/lib/whatsapp/mirror-inbound-media.ts`).
- **Tipo (MIME): hoje não há lista de permitidos.** `salvarArquivo` (`dados/arquivos.js:11-25`) grava qualquer MIME sem conferir o conteúdo (já registrado na auditoria, fase1-04 §9). A E3 deve:
  1. **criar a lista de permitidos**: áudio ogg/mpeg/mp4/aac/amr, vídeo mp4/3gpp, imagem jpeg/png/webp, documento pdf e os de escritório (a confirmar com a equipe);
  2. **normalizar o MIME antes de comparar**: tirar os parâmetros e pôr em minúsculas, `audio/ogg; codecs=opus` → `audio/ogg`. Esse foi um erro real do CRM, que recusava a nota de voz;
  3. **conferir os bytes mágicos** contra o tipo declarado (`OggS`, `%PDF`, `\xFF\xD8\xFF`, `\x89PNG`, `RIFF…WEBP`, `ftyp` para mp4/3gp).

  Fora da lista, ou com bytes que não batem, o arquivo não é guardado. A mensagem entra com o aviso "arquivo não aceito" e vai à equipe.
- **Extensão:** sempre a do MIME, nunca a do `filename` enviado pelo cliente. O CRM usa o nome do cliente só como rótulo de download.
- **Limites:** o SavixFlow guarda até 15 MB. Os limites da Meta (conferir na documentação atual de "supported media types") são, de memória:
  - áudio e vídeo: 16 MB;
  - imagem: 5 MB;
  - documento: 100 MB;
  - figurinha: 500 KB animada, 100 KB estática.

  **Acima de 15 MB, não pode sumir:** a mensagem entra na conversa como "arquivo de X MB não guardado (acima do limite)" e vai à equipe. É o equivalente ao CRM, que nesse caso mantém o link da Meta.
- **Falha no download** (Meta fora, tempo esgotado): o evento entra assim mesmo, com `arquivoId: null` e o aviso "mídia não baixada". Hoje o `.catch(() => null)` já faz isso; falta só a tela mostrar o aviso em vez de um anexo quebrado.
- **Repetição do webhook:** a gravação idempotente (`central.js:493`) já impede a duplicata. O download repetido gera um arquivo órfão; vale chavear pelo `midiaId` (o CRM usa o id da mídia no nome do objeto, e a reentrega reescreve o mesmo objeto).

## 4. Tela (Vitral)
- **Áudio:** `<audio controls preload="none">`, servido pela rota autenticada de arquivos (nunca URL pública: o CRM usa bucket público, e isso **não** serve para dado de cliente). Ogg/Opus toca no Chrome, Edge e Firefox; navegadores Safari mais antigos podem não tocar. Sempre oferecer **"baixar"** ao lado.
- **Vídeo:** `<video controls preload="metadata">` + baixar.
- **Figurinha:** como imagem pequena.
- **Local:** nome/endereço + link `https://www.google.com/maps?q=<lat>,<lng>`, sem mapa embutido (não manda dado a terceiro ao abrir a tela).
- **Reação:** o emoji sobre a mensagem-alvo; removida (`""`) apaga.
- **Sem texto:** a linha da conversa mostra o tipo ("🎤 Áudio 0:12", "🎬 Vídeo", "📍 Localização").

## 5. LGPD
- Áudio, vídeo e foto são dados pessoais, às vezes sensíveis: voz e imagem do titular.
- **Já resolvido:** a anonimização apaga os arquivos das mensagens. `motor/lgpd.js:263` junta o `m.anexo.arquivoId` de todas as mensagens, e `apagarArquivos` remove do disco e do banco. Basta a mídia nova continuar usando `m.anexo.arquivoId`. A retenção automática vem desligada por padrão (fase1-02).
- **Sem transcrição** neste mês. Quando vier, o texto transcrito passa pela máscara (E2) antes da IA.

## 6. Casos de teste sugeridos (unidade, no padrão `node:test`)
1. `normalizar`: um payload de cada tipo da tabela da seção 2 gera o evento esperado. Incluir:
   - `caption` de imagem, vídeo e documento;
   - `reaction` com emoji e com `""`;
   - `unsupported`.
2. Motor:
   - `anexo` áudio sem texto → `aguardando_atendente`, **sem** "sobre qual assunto" e **sem** registro de IA;
   - imagem sem legenda **e com a legenda "segue o comprovante"** → `comprovante` nos dois casos (regressão);
   - vídeo com legenda "olha o erro que aparece no sistema" → segue o fluxo do texto.
3. Motor: reação não chama `receberMensagem` (ou, se chamar, retorna sem mensagem do bot e sem não lida).
4. Canal:
   - MIME `audio/ogg; codecs=opus` aceito;
   - arquivo fora da lista ou com bytes que não batem com o MIME → não é guardado, e a mensagem entra com aviso;
   - arquivo de 16 MB → mensagem com aviso, sem arquivo e sem exceção;
   - falha do download → evento entra com aviso.
5. Aceite no celular: blocos 8b, 28, 29 e 30 do roteiro `ROTEIRO-FASE1-ACEITE-SEM-RESPOSTA.md`.
