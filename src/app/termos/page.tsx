import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos de Serviço | VisualizarTudo",
  description: "Termos de Serviço da plataforma VisualizarTudo.",
};

export default function TermosPage() {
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
            Termos de Serviço
          </h1>
          <p className="text-xs text-[#a1a1a6]">
            Última atualização: 03 de dezembro de 2026 • VisualizarTudo
          </p>
        </header>

        <section className="space-y-4 text-sm text-[#d1d1d6] leading-relaxed">
          <h2 className="text-lg font-bold text-white">1. Aceitação dos Termos</h2>
          <p>
            Ao acessar e utilizar o <strong>VisualizarTudo</strong>, você concorda com estes Termos
            de Serviço e com nossa{" "}
            <Link href="/privacidade" className="text-blue-400 underline">
              Política de Privacidade
            </Link>
            .
          </p>

          <h2 className="text-lg font-bold text-white pt-2">2. Objeto da plataforma</h2>
          <p>
            O VisualizarTudo fornece painéis de visualização e consolidação de métricas de
            campanhas do Meta Ads em modo somente leitura, mediante autorização expressa do titular
            ou gestor autorizado da conta de anúncios.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">3. Responsabilidades do usuário</h2>
          <p>
            O usuário declara possuir autorização legítima para conectar as contas de anúncios
            selecionadas na plataforma e compromete-se a manter suas credenciais de acesso em
            sigilo.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">4. Desconexão e encerramento</h2>
          <p>
            O acesso às contas conectadas pode ser encerrado a qualquer momento pelo próprio
            usuário no painel ou nas configurações do Facebook.
          </p>

          <h2 className="text-lg font-bold text-white pt-2">5. Contato</h2>
          <p>
            Dúvidas ou solicitações podem ser enviadas para{" "}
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
