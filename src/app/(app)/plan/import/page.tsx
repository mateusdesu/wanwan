import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ImportForm } from "./import-form";

export const metadata = { title: "Importar plano" };
export const maxDuration = 120; // a leitura por IA de planilhas grandes pode levar algumas dezenas de segundos

export default function ImportPage() {
  return (
    <div className="space-y-4 lg:max-w-2xl">
      <Link href="/plan" className="link-quiet group text-sm"><ChevronLeft size={16} className="transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden />Voltar</Link>
      <h1 className="text-xl font-bold lg:text-3xl">Importar planilha</h1>
      <div className="card space-y-2 text-sm text-muted">
        <p>Envie sua planilha <b>XLSX</b> ou <b>CSV</b> (até 5 MB), <b>em qualquer formato</b>.</p>
        <p>
          Se ela tiver as colunas <code>Refeição</code> e <code>Alimento</code> (+ Horário, Quantidade, Unidade, Kcal, Proteína, Carboidrato, Gordura),
          a leitura é imediata. Caso contrário, a <b>IA interpreta</b> o conteúdo e completa os valores que faltarem (tabela TACO ou estimativa).
        </p>
        <p>Você poderá revisar e editar o plano depois. Importação de PDF ainda não está disponível.</p>
        <p className="text-xs">O conteúdo da planilha é enviado a um provedor de IA (sem retenção de dados) apenas quando ela não está no padrão.</p>
      </div>
      <ImportForm />
    </div>
  );
}
