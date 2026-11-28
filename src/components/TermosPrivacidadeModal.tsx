import React from 'react';
import { ShieldCheck, X, FileText, Lock, Scale, AlertCircle } from 'lucide-react';

interface TermosPrivacidadeModalProps {
  aberto: boolean;
  aoFechar: () => void;
  aoAceitar?: () => void;
}

export const TermosPrivacidadeModal: React.FC<TermosPrivacidadeModalProps> = ({
  aberto,
  aoFechar,
  aoAceitar,
}) => {
  if (!aberto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-termos"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
    >
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-neutral-300 overflow-hidden">
        {/* Cabeçalho do Modal */}
        <div className="px-6 py-4 bg-[#7f1d1d] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-emerald-300" />
            <div>
              <h2 id="titulo-termos" className="text-base font-bold tracking-tight">
                Termos de Uso e Política de Privacidade & LGPD
              </h2>
              <p className="text-xs text-neutral-200">
                SITRIB • SEFIN Palmas & BIINAR/UFT — Conformidade Lei 13.709/2018 e Art. 198 do CTN
              </p>
            </div>
          </div>
          <button
            onClick={aoFechar}
            aria-label="Fechar termos de uso"
            className="p-1 rounded-lg hover:bg-white/10 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo Textual com Rolagem */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-neutral-700 leading-relaxed">
          <div className="p-3 bg-neutral-50 border-l-4 border-[#7f1d1d] rounded text-neutral-800">
            <strong>Resumo Executivo para o Cidadão:</strong> O Sistema de Inteligência Tributária (SITRIB) opera sob os princípios da finalidade pública, transparência ativa, justiça distributiva (Fairness) e sigilo fiscal estrito.
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#7f1d1d]" />
              1. Base Legal e Finalidade do Tratamento (Art. 7º e 23 da LGPD)
            </h3>
            <p>
              O tratamento de dados pessoais (CPF, Inscrição Imobiliária, dados cadastrais e débitos tributários) é realizado pela Secretaria de Finanças do Município de Palmas com amparo no <strong>Art. 7º, inciso III (execução de políticas públicas)</strong> e <strong>inciso II (cumprimento de obrigação legal)</strong> da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), em consonância com a Lei Complementar Municipal do Código Tributário de Palmas.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#7f1d1d]" />
              2. Sigilo Fiscal Absoluto (Art. 198 do Código Tributário Nacional)
            </h3>
            <p>
              Em estrito cumprimento ao <strong>Artigo 198 do CTN</strong>, é vedada a divulgação pública de informações sobre a situação econômica ou financeira do sujeito passivo ou de terceiros e sobre a natureza e o estado de seus negócios ou atividades.
            </p>
            <p>
              No SITRIB, a interface de <strong>Cidadão Contribuinte</strong> permite unicamente a visualização dos dados cadastrais e débitos vinculados ao seu próprio CPF previamente autenticado (Login Gov.br ou credencial validada). Nenhum cidadão possui acesso a dados de outros contribuintes.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#7f1d1d]" />
              3. Governança Algorítmica, Fairness e Direito à Explicação (Art. 20 da LGPD)
            </h3>
            <p>
              O modelo de Inteligência Artificial e a Fila de Priorização operam com salvaguardas de <strong>Justiça Fiscal (Fairness)</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Blind Inference (Inferência Cega):</strong> Os algoritmos preditivos de score não utilizam gênero, raça, crença ou atributos discriminatórios.
              </li>
              <li>
                <strong>Proteção do IPTU Social:</strong> Beneficiários de programas sociais, aposentados de baixa renda, pensionistas e pessoas com deficiência são <strong>formalmente excluídos de ações judiciais coercitivas</strong> e direcionados exclusivamente para programas de anistia e conciliação amigável.
              </li>
              <li>
                <strong>Direito à Revisão Humana:</strong> Conforme o Art. 20 da LGPD, todo contribuinte pode solicitar a revisão de qualquer decisão automatizada que afete seus interesses junto à Auditoria Fiscal da SEFIN.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-[#7f1d1d]" />
              4. Cookies e Tecnologias de Armazenamento Local
            </h3>
            <p>
              O portal utiliza apenas cookies estritamente necessários para a autenticação segura de sessão, persistência temporária do token de acesso e registro das preferências de acessibilidade (modo de alto contraste, escala de fonte e navegação por voz). Não utilizamos cookies de rastreamento para terceiros nem publicidade direcionada.
            </p>
          </section>
        </div>

        {/* Rodapé de Ações */}
        <div className="px-6 py-3.5 bg-neutral-100 border-t border-neutral-300 flex items-center justify-between">
          <div className="text-[11px] text-neutral-500 font-mono">
            Versão 2.1 — Atualizado para a Sprint 5 (Novembro/2026)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={aoFechar}
              className="px-4 py-2 text-xs font-semibold text-neutral-700 hover:text-neutral-900 border border-neutral-300 rounded-lg hover:bg-white transition-colors"
            >
              Fechar
            </button>
            {aoAceitar && (
              <button
                onClick={() => {
                  aoAceitar();
                  aoFechar();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-[#7f1d1d] hover:bg-[#601515] rounded-lg transition-colors shadow-sm"
              >
                Concordar e Continuar
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
