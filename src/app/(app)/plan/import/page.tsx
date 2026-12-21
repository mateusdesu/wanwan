import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ImportForm } from "./import-form";

export const metadata = { title: "Importar plano" };
export const maxDuration = 120; // a leitura por IA de planilhas grandes pode levar algumas dezenas de segundos

export default function ImportPage() {
  return (
    <div className="space-y-4 lg:max-w-2xl">
      <header>
        <Link href="/plan" className="btn-plain -ml-1.5"><ChevronLeft size={22} aria-hidden />Plano</Link>
        <h1 className="title-large">Importar planilha</h1>
      </header>
      <ImportForm />
      <div className="space-y-2 px-4 text-sm text-muted">
        <p>Aceita XLSX ou CSV de até 5 MB, em qualquer formato. PDF ainda não.</p>
        <p>
          Com as colunas <b>Refeição</b> e <b>Alimento</b> (e, se tiver, Horário, Quantidade, Unidade, Kcal, Proteína, Carboidrato, Gordura e Opção),
          a leitura é imediata.
        </p>
        <p>
          Fora desse padrão, o conteúdo é enviado a um provedor de IA, sem retenção de dados. A IA interpreta a planilha e completa o que faltar
          com a tabela TACO ou com estimativas. Depois você revisa o plano.
        </p>
      </div>
    </div>
  );
}
