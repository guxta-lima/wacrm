// Public privacy policy. Meta requires a privacy policy URL before a
// WhatsApp app can be published (live mode). The route sits outside
// (auth) and (dashboard) so it renders for anonymous visitors.

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Política de Privacidade',
};

export default function PrivacidadePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 leading-relaxed text-foreground">
      <h1 className="mb-6 text-3xl font-bold">Política de Privacidade</h1>

      <p className="mb-4">
        Este sistema é usado para atender conversas recebidas pelo WhatsApp
        Business. Esta página explica quais dados guardamos, para que servem e
        como pedir a exclusão.
      </p>

      <h2 className="mt-8 mb-2 text-xl font-semibold">Dados que coletamos</h2>
      <p className="mb-4">
        Nome e número de telefone de quem nos envia mensagem, o conteúdo das
        mensagens e arquivos trocados, e anotações feitas pela equipe de
        atendimento.
      </p>

      <h2 className="mt-8 mb-2 text-xl font-semibold">Para que usamos</h2>
      <p className="mb-4">
        Apenas para responder e organizar o atendimento. Não usamos os dados
        para publicidade e não os vendemos.
      </p>

      <h2 className="mt-8 mb-2 text-xl font-semibold">Compartilhamento</h2>
      <p className="mb-4">
        Os dados só passam pela Meta (WhatsApp), que transmite as mensagens, e
        pelo provedor de banco de dados que as armazena. Não há outro
        compartilhamento com terceiros.
      </p>

      <h2 className="mt-8 mb-2 text-xl font-semibold">Seus direitos e exclusão</h2>
      <p className="mb-4">
        Conforme a LGPD, você pode pedir acesso, correção ou exclusão dos seus
        dados a qualquer momento. Basta enviar uma mensagem pelo próprio
        WhatsApp de atendimento pedindo a exclusão; ela é feita em até 15 dias.
      </p>

      <p className="mt-10 text-sm text-muted-foreground">
        Última atualização: 03/12/2026.
      </p>
    </main>
  );
}
