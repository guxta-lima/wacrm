// E4 (escolha digitada tolerante) e E5 (limite de 2 reenvios, depois atendente), do recado do mês "cliente sem resposta".
// Escritos SOBRE o motor com o hotfix 844eed9 (E1): a E4 entra em cima dele.
// Referência de comportamento: Savix CRM, src/lib/flows/engine.ts (matchTypedChoice) e src/lib/flows/fallback.ts.
// Regras:
// E4.1 com pergunta pendente, valem como número da opção: "2", "2)", "2.", "2:", "2 -", "#2", "nº 2", "no 2", "opção 2", "opcao 2", "op 2".
//      Normaliza antes: sem acento, minúsculas, espaços juntos e aparados.
// E4.2 com pergunta pendente de EMPRESA, vale o nome da opção (fantasia ou razão social), sem acento e sem maiúscula.
// E4.3 não adivinha: "quero a 2", "2 por favor", "10/12" e números com 3 dígitos NÃO são escolha.
// E4.4 número fora da lista não escolhe nada (cai no E5).
// E5.1 resposta que não serve a uma pergunta pendente: reenvia a pergunta no máximo 2 vezes; na 3ª, encaminha a um atendente.
// E5.2 o contador zera quando a escolha é válida (e com uma pergunta nova).
// E5.3 (decisão aprovada pelo gestor, blocos 33/34) menu de ASSUNTOS pendente + texto sem número:
//      com assunto detectável, encaminha (como hoje); sem assunto detectável, reenvia o menu e CONTA para o limite.
'use strict';
process.env.TZ = 'America/Sao_Paulo';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/motor/engine');

const T0 = new Date(2026, 11, 3, 10, 0).getTime();
const TEL = '+55 15 99999-0001'; // k1 Marina: e1 Andrade Peças, e2 Andrade Log
let seq = 0;
const falar = (S, texto, ia, dt) => M.receberMensagem(S, { canal: 'whatsapp', waId: 'tol' + (++seq), telefone: TEL, texto, ia: ia || null }, T0 + (dt || 0));
const conv = S => S.conversas.find(c => c.contatoId === 'k1');
const textosBot = cv => cv.msgs.filter(m => m.de === 'bot').map(m => m.texto || '');
const entregou = (S, guiaId) => S.envios.some(e => e.guiaId === guiaId && e.tipo === 'documento');
const pendente = cv => cv.contexto.pendente && cv.contexto.pendente.tipo;

// mesmo cenário do motor-escolha-pendente: as duas empresas têm DAS aberta, então a empresa é perguntada
function duasDas() {
  const S = M.seed(T0); S.canal.real = false;
  const g = JSON.parse(JSON.stringify(S.guias.find(x => x.id === 'g1')));
  Object.assign(g, { id: 'g8', empresaId: 'e2' }); S.guias.push(g);
  for (const x of S.guias) if (x.id === 'g1' || x.id === 'g8') { x.vencOriginal = '2026-12-28'; for (const v of x.versoes) v.prazoPagamento = '2026-12-28'; }
  return S;
}
function perguntaEmpresa() {
  const S = duasDas();
  falar(S, 'Me manda a guia do DAS', { intencao: 'enviar_guia' }, 0);
  assert.equal(pendente(conv(S)), 'empresa', 'pré-condição: a empresa foi perguntada');
  return S;
}
function menuAssuntos() {
  const S = M.seed(T0); S.canal.real = false;
  falar(S, 'Tenho uma questão para resolver com vocês', null, 0);
  assert.equal(pendente(conv(S)), 'assunto', 'pré-condição: o menu de assuntos foi enviado');
  return S;
}

/* ---------- E4: escolha digitada tolerante ---------- */
for (const texto of ['2)', '2.', '2:', '2 -', '#2', 'nº 2', 'no 2', 'opção 2', 'Opcao 2', 'op 2', '  2  ']) {
  test(`E4.1 menu de assuntos: "${texto}" escolhe a opção 2 (folha)`, () => {
    const S = menuAssuntos();
    falar(S, texto, { intencao: 'desconhecido' }, 5e3);
    const cv = conv(S);
    assert.equal(cv.assunto, 'folha', 'opção 2 do menu');
    assert.equal(cv.status, 'aguardando_atendente');
  });
}

for (const texto of ['2)', 'opção 2', '#2']) {
  test(`E4.1 pergunta de empresa: "${texto}" escolhe a 2ª empresa e entrega a DAS dela, mesmo com a IA dizendo outra coisa`, () => {
    const S = perguntaEmpresa();
    falar(S, texto, { intencao: 'enviar_guia' }, 5e3);
    assert.ok(entregou(S, 'g8'), 'DAS da Andrade Log');
    assert.equal(entregou(S, 'g1'), false);
  });
}

test('E4.2 pergunta de empresa: o nome digitado sem acento e em minúsculas escolhe a empresa', () => {
  const S = perguntaEmpresa();
  falar(S, 'andrade log', { intencao: 'desconhecido' }, 5e3);
  assert.ok(entregou(S, 'g8'), 'DAS da Andrade Log');
  assert.equal(textosBot(conv(S)).some(t => /sobre qual assunto/.test(t)), false, 'não mandou o menu de assuntos');
});

test('E4.2 pergunta de empresa: o nome com acento e maiúsculas também vale (Andrade Peças → 1ª empresa)', () => {
  const S = perguntaEmpresa();
  falar(S, 'ANDRADE PEÇAS', null, 5e3);
  assert.ok(entregou(S, 'g1'), 'DAS da Andrade Peças');
});

for (const texto of ['quero a 2', '2 por favor', '10/12', '222']) {
  test(`E4.3 não adivinha: "${texto}" não é escolha da 2ª empresa`, () => {
    const S = perguntaEmpresa();
    falar(S, texto, null, 5e3);
    assert.equal(entregou(S, 'g8'), false, 'não entregou a DAS da 2ª empresa');
    const ult = S.auditoria.filter(x => x.acao === 'intencao').pop();
    assert.doesNotMatch(ult.detalhe, /: escolha$/, 'não virou escolha: ' + ult.detalhe);
  });
}

test('E4.4 número fora da lista ("9)") não escolhe nada e reenvia a pergunta', () => {
  const S = perguntaEmpresa();
  falar(S, '9)', null, 5e3);
  const cv = conv(S);
  assert.equal(entregou(S, 'g1') || entregou(S, 'g8'), false);
  assert.equal(pendente(cv), 'empresa', 'a pergunta continua pendente');
  const reenvio = textosBot(cv).pop();
  assert.match(reenvio, /Para qual empresa/, 'repete a pergunta');
  assert.match(reenvio, /1\) Andrade Peças\n2\) Andrade Log/, 'com a lista de opções, não só "Não entendi"');
});

/* ---------- E5: limite de 2 reenvios, depois atendente ---------- */
test('E5.1 menu de assuntos: 2 números inválidos reenviam; o 3º encaminha a um atendente (hoje repete sem fim)', () => {
  const S = menuAssuntos();
  const cv = conv(S);
  falar(S, '99', null, 5e3);
  assert.equal(cv.status, 'bot'); assert.equal(pendente(cv), 'assunto', '1º reenvio');
  assert.match(textosBot(cv).pop(), /sobre qual assunto[\s\S]*2\) Folha/, 'o reenvio é o MENU, com a lista');
  falar(S, '98', null, 10e3);
  assert.equal(cv.status, 'bot'); assert.equal(pendente(cv), 'assunto', '2º reenvio');
  const antes = textosBot(cv).length;
  falar(S, '97', null, 15e3);
  assert.equal(cv.status, 'aguardando_atendente', 'na 3ª, vai para a equipe');
  assert.equal(pendente(cv), undefined, 'a pergunta foi encerrada');
  assert.ok(cv.slaAte > T0, 'com prazo de atendimento');
  assert.ok(textosBot(cv).length > antes, 'o cliente foi avisado');
  assert.doesNotMatch(textosBot(cv).pop(), /Não entendi a opção/, 'não repetiu o "Não entendi" pela 3ª vez');
});

test('E5.1 pergunta de empresa: 2 inválidas reenviam; a 3ª encaminha a um atendente', () => {
  const S = perguntaEmpresa();
  const cv = conv(S);
  falar(S, '99', null, 5e3);
  falar(S, '98', null, 10e3);
  assert.equal(cv.status, 'bot', 'ainda no robô depois de 2');
  falar(S, '97', null, 15e3);
  assert.equal(cv.status, 'aguardando_atendente');
  assert.equal(entregou(S, 'g1') || entregou(S, 'g8'), false);
});

test('E5.2 o contador zera com uma escolha válida', () => {
  const S = menuAssuntos();
  const cv = conv(S);
  falar(S, '99', null, 5e3);
  falar(S, '2', null, 10e3);
  assert.equal(cv.assunto, 'folha', 'escolheu depois de 1 erro');
  // nova conversa de menu: os erros anteriores não contam
  const S2 = perguntaEmpresa();
  const cv2 = conv(S2);
  falar(S2, '99', null, 5e3);
  falar(S2, '1', null, 10e3);
  assert.ok(entregou(S2, 'g1'));
  falar(S2, 'Me manda a guia do DAS', { intencao: 'enviar_guia' }, 20e3);
  if (pendente(cv2) === 'empresa') {
    falar(S2, '99', null, 25e3);
    falar(S2, '98', null, 30e3);
    assert.equal(cv2.status, 'bot', 'o erro da pergunta anterior não somou');
  }
});

test('E5.3 menu de assuntos + texto com assunto detectável: encaminha pelo assunto (comportamento atual mantido)', () => {
  const S = menuAssuntos();
  falar(S, 'é sobre o holerite da Joana', null, 5e3);
  const cv = conv(S);
  assert.equal(cv.assunto, 'folha');
  assert.equal(cv.status, 'aguardando_atendente');
});

test('E5.3 menu de assuntos + texto sem número e sem assunto: reenvia o menu e conta para o limite', () => {
  const S = menuAssuntos();
  const cv = conv(S);
  falar(S, 'quero a 2', null, 5e3);
  assert.equal(cv.status, 'bot', 'não encaminhou para "outros" na 1ª');
  assert.equal(pendente(cv), 'assunto', 'o menu continua pendente');
  assert.notEqual(cv.assunto, 'folha', '"quero a 2" não é escolha');
  falar(S, 'hmm', null, 10e3);
  assert.equal(cv.status, 'bot', '2º reenvio');
  falar(S, 'xyz', null, 15e3);
  assert.equal(cv.status, 'aguardando_atendente', 'na 3ª, vai para a equipe');
});
