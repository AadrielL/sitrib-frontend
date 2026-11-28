import React, { useState, useEffect } from 'react';
import { Cookie, Shield, Check, ExternalLink } from 'lucide-react';
import { TermosPrivacidadeModal } from './TermosPrivacidadeModal';

const CHAVE_STORAGE = 'sitrib_cookie_consent_v1';

export const CookieConsentBanner: React.FC = () => {
  const [visivel, setVisivel] = useState(false);
  const [modalTermosAberto, setModalTermosAberto] = useState(false);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_STORAGE);
      if (!salvo) {
        // Exibe após 600ms de carregamento inicial
        const timer = setTimeout(() => setVisivel(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignora erro em modo restrito
    }
  }, []);

  const salvarConsentimento = (nivel: 'todos' | 'essenciais') => {
    try {
      localStorage.setItem(
        CHAVE_STORAGE,
        JSON.stringify({
          data_consentimento: new Date().toISOString(),
          nivel: nivel,
          versao_termos: '5.0-LGPD',
        })
      );
    } catch {
      // Falha silenciosa de localStorage
    }
    setVisivel(false);
  };

  if (!visivel) {
    return (
      <>
        <TermosPrivacidadeModal
          aberto={modalTermosAberto}
          aoFechar={() => setModalTermosAberto(false)}
          aoAceitar={() => salvarConsentimento('todos')}
        />
      </>
    );
  }

  return (
    <>
      <aside
        aria-label="Aviso de consentimento de cookies e privacidade LGPD"
        className="fixed bottom-0 inset-x-0 z-40 p-4 sm:p-5 bg-neutral-900/95 text-white backdrop-blur-md border-t-2 border-[#7f1d1d] shadow-2xl animate-slideUp"
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Lado Esquerdo: Mensagem e Ícone */}
          <div className="flex items-start gap-3.5 max-w-3xl">
            <div className="w-9 h-9 rounded-lg bg-[#7f1d1d] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Cookie className="w-5 h-5 text-amber-300" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> Privacidade & Conformidade LGPD (Lei 13.709/2018)
                </span>
                <span className="text-[10px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded font-mono">
                  SEFIN Palmas
                </span>
              </div>
              <p className="text-xs text-neutral-200 leading-relaxed">
                Utilizamos cookies estritamente necessários para autenticação segura, integridade da sessão do servidor e preferências de acessibilidade (WCAG AAA). Seus dados fiscais são protegidos sob <strong>Sigilo Fiscal (Art. 198 CTN)</strong> e regras de <strong>Fairness Algorítmico</strong>.
              </p>
            </div>
          </div>

          {/* Lado Direito: Ações e Link de Termos */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full md:w-auto justify-end">
            <button
              type="button"
              onClick={() => setModalTermosAberto(true)}
              className="text-xs text-neutral-300 hover:text-white underline underline-offset-4 flex items-center gap-1 py-1.5 px-2 transition-colors cursor-pointer"
            >
              <span>Termos & Privacidade</span>
              <ExternalLink className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={() => salvarConsentimento('essenciais')}
              className="px-3.5 py-2 text-xs font-semibold text-neutral-200 bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 rounded-lg transition-colors cursor-pointer"
            >
              Apenas Essenciais
            </button>

            <button
              type="button"
              onClick={() => salvarConsentimento('todos')}
              className="px-4 py-2 text-xs font-bold text-white bg-[#7f1d1d] hover:bg-[#991b1b] rounded-lg shadow transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Concordar e Aceitar</span>
            </button>
          </div>
        </div>
      </aside>

      <TermosPrivacidadeModal
        aberto={modalTermosAberto}
        aoFechar={() => setModalTermosAberto(false)}
        aoAceitar={() => salvarConsentimento('todos')}
      />
    </>
  );
};
