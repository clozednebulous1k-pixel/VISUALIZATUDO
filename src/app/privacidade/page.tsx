import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidade | VisualizarTudo",
  description:
    "Política de Privacidade do VisualizarTudo para integração com Meta Ads e gerenciamento de relatórios de campanhas.",
};

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-[#070709] text-[#f5f5f7] px-6 py-12 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <Link
            href="/"
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
          >
            ← Voltar para o VisualizarTudo
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Política de Privacidade
          </h1>
          <p className="text-xs text-[#a1a1a6]">
            Última atualização: 03 de dezembro de 2026 • VisualizarTudo
          </p>
        </header>

        <section className="space-y-4 text-sm text-[#d1d1d6] leading-relaxed">
          <h2 className="text-lg font-bold text-white">1. Quem somos</h2>
          <p>
            O <strong>VisualizarTudo</strong> é uma plataforma de análise e acompanhamento de
            métricas de campanhas publicitárias (Meta Ads), desenvolvida para exibir relatórios
            de desempenho de forma clara e segura para anunciantes e gestores de tráfego.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">2. Dados coletados via Meta / Facebook</h2>
          <p>
            Quando o usuário autoriza voluntariamente sua conta através do botão{" "}
            <strong>Conectar com Facebook (OAuth)</strong>, coletamos exclusivamente os dados
            necessários para exibir os relatórios de anúncios solicitados:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Nome e identificador básico do perfil do Facebook autenticado.</li>
            <li>
              Lista de contas de anúncios vinculadas ao perfil, para que o usuário escolha quais
              deseja conectar.
            </li>
            <li>
              Métricas de desempenho de campanhas (investimento, impressões, cliques, leads,
              compras, faturamento, CPC, CPM, CTR e ROAS) por meio da permissão{" "}
              <code className="text-white">ads_read</code>.
            </li>
            <li>
              Token de acesso OAuth fornecido pela Meta, armazenado de forma segura no servidor
              para manter a sincronização dos relatórios.
            </li>
          </ul>

          <h2 className="text-lg font-bold text-white pt-2">3. Como usamos os dados</h2>
          <p>Os dados obtidos da API da Meta são utilizados exclusivamente para:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>Exibir painéis, gráficos e tabelas de desempenho das campanhas conectadas.</li>
            <li>Permitir o acompanhamento em tempo real pelo próprio anunciante ou sua agência autorizada.</li>
          </ul>
          <p>
            <strong>Não vendemos, alugamos ou compartilhamos</strong> seus dados de anúncios ou
            tokens de acesso com terceiros para fins comerciais ou publicitários.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">4. Armazenamento e segurança</h2>
          <p>
            Os tokens de acesso e identificadores das contas conectadas são armazenados em ambiente
            de servidor protegido (Google Cloud / Firebase Firestore) com regras restritivas de
            acesso, não sendo expostos ao navegador do usuário nem a terceiros não autorizados.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">5. Revogação e exclusão de dados</h2>
          <p>
            Você pode desconectar sua conta de anúncios a qualquer momento diretamente pelo painel
            do VisualizarTudo ou revogar o acesso do aplicativo em{" "}
            <strong>Configurações do Facebook → Integrações comerciais</strong>. Para solicitar a
            exclusão completa de seus dados, siga as instruções em nossa{" "}
            <Link href="/exclusao-de-dados" className="text-blue-400 underline">
              página de Exclusão de Dados
            </Link>{" "}
            ou envie um e-mail para{" "}
            <a href="mailto:consultoriawebmidia@gmail.com" className="text-blue-400 underline">
              consultoriawebmidia@gmail.com
            </a>
            .
          </p>

          <h2 className="text-lg font-bold text-white pt-2">6. Contato</h2>
          <p>
            Em caso de dúvidas sobre esta Política de Privacidade ou sobre o tratamento de seus
            dados (LGPD), entre em contato pelo e-mail:{" "}
            <a href="mailto:consultoriawebmidia@gmail.com" className="text-blue-400 underline">
              consultoriawebmidia@gmail.com
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
