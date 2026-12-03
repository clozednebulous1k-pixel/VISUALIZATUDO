import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Exclusão de Dados | VisualizarTudo",
  description:
    "Instruções para revogar acesso e excluir dados conectados via Facebook/Meta Ads no VisualizarTudo.",
};

export default function ExclusaoDeDadosPage() {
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
            Instruções de Exclusão de Dados do Usuário
          </h1>
          <p className="text-xs text-[#a1a1a6]">VisualizarTudo • Integração Meta Ads</p>
        </header>

        <section className="space-y-4 text-sm text-[#d1d1d6] leading-relaxed">
          <p>
            Você pode remover sua conta de anúncios e excluir todos os tokens e registros
            vinculados ao <strong>VisualizarTudo</strong> seguindo qualquer uma das opções abaixo:
          </p>

          <h2 className="text-lg font-bold text-white pt-2">
            Opção 1 — Diretamente pelo Facebook
          </h2>
          <ol className="list-decimal pl-6 space-y-1.5">
            <li>
              Acesse sua conta do Facebook e vá em{" "}
              <strong>Configurações e privacidade → Configurações</strong>.
            </li>
            <li>
              Clique em <strong>Integrações comerciais</strong> (ou{" "}
              <strong>Aplicativos e sites</strong>).
            </li>
            <li>
              Localize <strong>VisualizarTudo</strong> e clique em <strong>Remover</strong>.
            </li>
          </ol>

          <h2 className="text-lg font-bold text-white pt-2">
            Opção 2 — Solicitação direta por e-mail
          </h2>
          <p>
            Envie um e-mail para{" "}
            <a href="mailto:consultoriawebmidia@gmail.com" className="text-blue-400 underline">
              consultoriawebmidia@gmail.com
            </a>{" "}
            com o assunto <strong>&quot;Exclusão de Dados - VisualizarTudo&quot;</strong> informando
            o nome do perfil do Facebook ou o ID da conta de anúncios (
            <code className="text-white">act_XXXX</code>). Todos os tokens e vínculos armazenados
            serão excluídos permanentemente em até 48 horas.
          </p>
        </section>
      </div>
    </div>
  );
}
