# Material para a equipe do SavixFlow (opção A: arquivos, não commits)

04/12/2026. O gestor leva ao Coordenador, que decide onde colar. Nada aqui foi escrito no repositório do SavixFlow.

| Arquivo | Para | O que é |
|---|---|---|
| `motor-escolha-tolerante.test.js` | Bússola (E4, E5) | 26 testes `node:test` para colar em `test/`. Escritos **sobre o main + hotfix 844eed9 (E1)**. |
| `referencia-e4-e5.patch` | Bússola | **Opcional.** Uma implementação de referência (≈30 linhas no `engine.js`) usada só para provar que os testes são atingíveis. A equipe pode ignorá-la e fazer do seu jeito. O reenvio repete a pergunta **com a lista** (o menu, ou as empresas/guias). |
| `DESENHO-E3-MIDIA.md` | Mensageiro, Bússola, Vitral (E3) | Tipos de mensagem, download, limites, tela, LGPD e casos de teste. |

## Como os testes foram conferidos
Numa cópia privada do `main` bd7cdd0, com o 844eed9 aplicado e sem `node_modules`:

- **Sem a E4/E5:** 19 dos 26 falham, exatamente nos defeitos. Os 7 que passam são controles: "quero a 2", "2 por favor", "10/12" e "222" não são escolha; "  2  " já funciona; encaminhamento por assunto detectável; zerar contador.
- **Com o patch de referência:** 26 de 26 passam. Os testes do motor (`test/*motor*.test.js`) ficam **sem nenhuma falha nova** em relação ao main + hotfix. `rodarTestes()` passa com 0 falhas.
- Na cópia, 8 arquivos `test/motor-*.test.js` já falhavam antes de qualquer mudança, provavelmente por dependência ausente sem `node_modules`. Isso não tem relação com a E4/E5; confirmar com `npm test` completo.
- **Não rodei** a trava de cobertura (`scripts/limite-cobertura.js`) nem a suíte inteira.

## Uma decisão embutida (aprovada pelo gestor, blocos 33/34)
Com o menu de assuntos pendente e texto sem número:
- com assunto detectável, encaminha;
- sem assunto, reenvia o menu e conta para o limite.

A referência trata "outro assunto" e "é outra coisa" como a opção **Outros assuntos**, para manter o teste existente `pedido sem assunto reconhecido…` (`cobertura-motor-atendimento.test.js:283`), que espera `outros` para "é outra coisa".

## Revisão do agente do SavixFlow (04/12)
- **Conferência:** com o `node_modules` do projeto, 26/26 com o patch, e os testes do motor com 0 falhas (874 testes). As 8 falhas da minha cópia eram só a falta de `node_modules`.
- **Ajuste feito:** o reenvio agora repete a pergunta com a lista; antes era só "Não entendi a opção". Os testes conferem isso.
- **Decisões para a Bússola registrar:**
  - `/outr[oa]s?/` → "Outros assuntos". Também pega frases como "outra guia", mas `detectarAssunto` vem antes, então o risco é baixo.
  - Na 3ª falha, a pergunta de empresa ou guia vai para o assunto `guias`. A chave `guias` existe em `ASSUNTOS` (lista fixa), e `regraDe` cai na regra `outros` ou em `semRegra` se o escritório não configurou `guias`. Mesmo assim, conferir na configuração por departamento da Salud.
- **E3:** corrigidos a legenda de imagem/documento (continua comprovante), a lista de permitidos com bytes mágicos (hoje não existe) e o item de LGPD (já resolvido em `lgpd.js:263`).
