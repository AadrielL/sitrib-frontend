import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Eye,
  Keyboard,
  X,
  LogOut,
} from 'lucide-react';
import type { AbaNavegacao } from './Navbar';
import type { UsuarioLogado } from '../types/tributario';
import { iniciarCapturaVozUniversal } from '../utils/gravadorVoz';
import type { SessaoGravacao } from '../utils/gravadorVoz';

export type ModoVisual = 'padrao' | 'limpo' | 'contraste';

interface AcessibilidadeBarProps {
  abaAtiva: AbaNavegacao;
  aoMudarAba: (aba: AbaNavegacao) => void;
  modoVisual: ModoVisual;
  aoMudarModoVisual: (modo: ModoVisual) => void;
  escalaFonte: number;
  aoMudarEscalaFonte: (delta: number) => void;
  usuario?: UsuarioLogado | null;
  aoSair?: () => void;
}

export const AcessibilidadeBar: React.FC<AcessibilidadeBarProps> = ({
  abaAtiva,
  aoMudarAba,
  modoVisual,
  aoMudarModoVisual,
  escalaFonte,
  aoMudarEscalaFonte,
  usuario,
  aoSair,
}) => {
  const [ouvindoVoz, setOuvindoVoz] = useState(false);
  const [mensagemVoz, setMensagemVoz] = useState<string | null>(null);
  const [transcricaoAoVivo, setTranscricaoAoVivo] = useState<string>('');
  const [falando, setFalando] = useState(false);
  const [modalAtalhosAberto, setModalAtalhosAberto] = useState(false);

  const sessaoVozRef = useRef<SessaoGravacao | null>(null);
  const timerInatividadeRef = useRef<any>(null);
  const ultimaTranscricaoRef = useRef<string>('');

  // 1. VOZ JOVEM, DINÂMICA E ENÉRGICA (SpeechSynthesis)
  const falarTexto = (texto: string, aoTerminar?: () => void) => {
    if (!('speechSynthesis' in window)) {
      aoTerminar?.();
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'pt-BR';

    // Seleciona vozes jovens e modernas brasileiras disponíveis
    const vozes = window.speechSynthesis.getVoices();
    const vozJovem =
      vozes.find(
        (v) =>
          v.lang.replace('_', '-').toLowerCase().includes('pt-br') &&
          (v.name.includes('Google') ||
            v.name.includes('Natural') ||
            v.name.includes('Francisca') ||
            v.name.includes('Luciana') ||
            v.name.includes('Camila') ||
            v.name.includes('Vitoria') ||
            v.name.includes('Felipe') ||
            v.name.includes('Yuri') ||
            v.name.includes('Letícia'))
      ) || vozes.find((v) => v.lang.toLowerCase().includes('pt'));

    if (vozJovem) {
      utterance.voice = vozJovem;
    }

    // Timbre jovem e tom amigável
    utterance.pitch = 1.22;
    utterance.rate = 1.14;

    utterance.onstart = () => setFalando(true);
    utterance.onend = () => {
      setFalando(false);
      aoTerminar?.();
    };
    utterance.onerror = () => {
      setFalando(false);
      aoTerminar?.();
    };

    window.speechSynthesis.speak(utterance);
  };

  // 2. REINICIA TIMER DE 5 SEGUNDOS DE INATIVIDADE
  const renovarTimerInatividade = () => {
    if (timerInatividadeRef.current) {
      clearTimeout(timerInatividadeRef.current);
    }
    timerInatividadeRef.current = setTimeout(() => {
      // Passaram 5 segundos sem novo áudio: autoexecuta imediatamente
      if (sessaoVozRef.current && sessaoVozRef.current.estaGravando()) {
        const textoAcumulado = ultimaTranscricaoRef.current;
        sessaoVozRef.current.parar();
        sessaoVozRef.current = null;
        setOuvindoVoz(false);
        if (textoAcumulado && textoAcumulado.trim()) {
          processarComandoVoz(textoAcumulado.trim());
        } else {
          tratarComandoNaoEntendido();
        }
      }
    }, 5000);
  };

  const tratarComandoNaoEntendido = (comandoFalado?: string) => {
    const textoAviso = comandoFalado
      ? `Não consegui entender "${comandoFalado}". Pode repetir para onde deseja ir?`
      : 'Não ouvi o comando. Pode falar novamente para onde deseja ir?';
    
    setMensagemVoz(textoAviso);
    falarTexto(textoAviso, () => {
      // Ao terminar de falar a pergunta, reabre o microfone automaticamente
      setTimeout(() => {
        iniciarEscuta();
      }, 400);
    });
  };

  const iniciarEscuta = () => {
    if (sessaoVozRef.current && sessaoVozRef.current.estaGravando()) {
      sessaoVozRef.current.parar();
    }
    ultimaTranscricaoRef.current = '';
    setTranscricaoAoVivo('');

    const sessao = iniciarCapturaVozUniversal({
      aoIniciar: () => {
        setOuvindoVoz(true);
        setMensagemVoz('Ouvindo... Fale o destino desejado.');
        renovarTimerInatividade();
      },
      aoProgresso: (texto) => {
        ultimaTranscricaoRef.current = texto;
        setTranscricaoAoVivo(texto);
        renovarTimerInatividade();
      },
      aoConcluir: (textoFinal) => {
        if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
        setOuvindoVoz(false);
        sessaoVozRef.current = null;
        const texto = (textoFinal || ultimaTranscricaoRef.current || '').trim();
        if (texto) {
          setTranscricaoAoVivo(texto);
          processarComandoVoz(texto);
        } else {
          tratarComandoNaoEntendido();
        }
      },
      aoErro: (erro) => {
        if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
        setOuvindoVoz(false);
        sessaoVozRef.current = null;
        setMensagemVoz(erro);
        setTimeout(() => setMensagemVoz(null), 4000);
      },
    });

    sessaoVozRef.current = sessao;
  };

  // 3. INICIALIZAÇÃO AUTOMÁTICA POR PADRÃO
  useEffect(() => {
    // Inicia escuta automática logo ao carregar
    const timerAuto = setTimeout(() => {
      iniciarEscuta();
    }, 1200);

    // Se o navegador exigir interação prévia do usuário, ativa no primeiro toque/clique
    const handlePrimeiraInteracao = () => {
      if (!sessaoVozRef.current || !sessaoVozRef.current.estaGravando()) {
        iniciarEscuta();
      }
      window.removeEventListener('pointerdown', handlePrimeiraInteracao);
    };
    window.addEventListener('pointerdown', handlePrimeiraInteracao);

    return () => {
      clearTimeout(timerAuto);
      window.removeEventListener('pointerdown', handlePrimeiraInteracao);
      if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
      if (sessaoVozRef.current) sessaoVozRef.current.parar();
    };
  }, []);

  // Atalhos de teclado globais (Alt + 1..5, Alt + V, Alt + L, Alt + C)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;

      if (e.key === '1') {
        e.preventDefault();
        aoMudarAba('painel');
        falarTexto('Navegando para o Painel Geral.');
      } else if (e.key === '2') {
        e.preventDefault();
        aoMudarAba('dossie');
        falarTexto('Navegando para a Consulta e Dossiê Fiscal.');
      } else if (e.key === '3') {
        e.preventDefault();
        aoMudarAba('fila');
        falarTexto('Navegando para a Fila de Cobrança.');
      } else if (e.key === '4') {
        e.preventDefault();
        aoMudarAba('macrorregioes');
        falarTexto('Navegando para Macrorregiões Fiscais e Mapa.');
      } else if (e.key === '5') {
        e.preventDefault();
        aoMudarAba('simulador');
        falarTexto('Navegando para o Simulador de Tributos.');
      } else if (e.key.toLowerCase() === 'v') {
        e.preventDefault();
        alternarMicrofone();
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        lerConteudoTela();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        aoMudarModoVisual(modoVisual === 'contraste' ? 'padrao' : 'contraste');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [abaAtiva, modoVisual]);

  const processarComandoVoz = (comandoBruto: string) => {
    const comando = (comandoBruto || '').toLowerCase().trim();
    setMensagemVoz(`Comando: "${comandoBruto}"`);

    // 1. MACRORREGIÕES E MAPA DE PALMAS
    if (
      comando.includes('mapa') ||
      comando.includes('região') ||
      comando.includes('regiao') ||
      comando.includes('regiões') ||
      comando.includes('regioes') ||
      comando.includes('macrorregi') ||
      comando.includes('calor') ||
      comando.includes('palmas') ||
      comando.includes('territóri') ||
      comando.includes('territori') ||
      comando.includes('aureny') ||
      comando.includes('taquaralto') ||
      comando.includes('graciosa')
    ) {
      aoMudarAba('macrorregioes');
      falarTexto('Navegando para o Mapa Territorial e Macrorregiões Fiscais de Palmas.');
    }
    // 2. FILA DE COBRANÇA
    else if (
      comando.includes('fila') ||
      comando.includes('devedor') ||
      comando.includes('cobrança') ||
      comando.includes('cobranca') ||
      comando.includes('prioritári') ||
      comando.includes('prioritari')
    ) {
      aoMudarAba('fila');
      falarTexto('Navegando para a Fila Prioritária de Cobrança.');
    }
    // 3. REVISÃO DE MULTAS E ENCARGOS
    else if (
      comando.includes('multa') ||
      comando.includes('revis') ||
      comando.includes('saneamento') ||
      comando.includes('encargo') ||
      comando.includes('erro') ||
      comando.includes('anomalia')
    ) {
      aoMudarAba('multas');
      falarTexto('Navegando para a Revisão de Multas e Saneamento de Encargos.');
    }
    // 4. DOSSIÊ / CONSULTA CPF
    else if (
      comando.includes('dossi') ||
      comando.includes('cpf') ||
      comando.includes('cnpj') ||
      comando.includes('busca') ||
      comando.includes('consult') ||
      comando.includes('contribuinte')
    ) {
      aoMudarAba('dossie');
      falarTexto('Navegando para o Dossiê e Consulta Cadastral.');
    }
    // 5. PAINEL GERAL / DASHBOARD
    else if (
      comando.includes('painel') ||
      comando.includes('dash') ||
      comando.includes('geral') ||
      comando.includes('início') ||
      comando.includes('inicio') ||
      comando.includes('home')
    ) {
      aoMudarAba('painel');
      falarTexto('Navegando para o Painel Geral de Arrecadação.');
    }
    // 6. CAPACIDADE CONTRIBUTIVA E NEGOCIAÇÃO
    else if (
      comando.includes('capacidade') ||
      comando.includes('negocia') ||
      comando.includes('fairness') ||
      comando.includes('acordo') ||
      comando.includes('parcela')
    ) {
      aoMudarAba('capacidade');
      falarTexto('Navegando para o painel de Capacidade Contributiva e Negociação.');
    }
    // 7. AGENTES FISCAIS DE IA
    else if (
      comando.includes('agente') ||
      comando.includes('ia') ||
      comando.includes('inteligência') ||
      comando.includes('inteligencia') ||
      comando.includes('robô') ||
      comando.includes('robo') ||
      comando.includes('assistente')
    ) {
      aoMudarAba('agentes');
      falarTexto('Navegando para o Catálogo de Assistentes Fiscais de Inteligência Artificial.');
    }
    // 8. RECEITAS MUNICIPAIS E TRANSPARÊNCIA
    else if (
      comando.includes('receita') ||
      comando.includes('arrecada') ||
      comando.includes('transparência') ||
      comando.includes('transparencia') ||
      comando.includes('prefeitura')
    ) {
      aoMudarAba('receitas');
      falarTexto('Navegando para a Consulta de Receitas Municipais.');
    }
    // 9. SIMULADOR DE REAJUSTE
    else if (
      comando.includes('simula') ||
      comando.includes('reajuste') ||
      comando.includes('alíquota') ||
      comando.includes('aliquota') ||
      comando.includes('tarifa')
    ) {
      aoMudarAba('simulador');
      falarTexto('Navegando para o Simulador de Reajuste Tributário.');
    }
    // 10. ACESSIBILIDADE
    else if (comando.includes('ler') || comando.includes('falar') || comando.includes('ajuda')) {
      lerConteudoTela();
    } else if (comando.includes('contraste')) {
      aoMudarModoVisual('contraste');
      falarTexto('Modo alto contraste ativado.');
    } else if (comando.includes('limpo') || comando.includes('simplificado')) {
      aoMudarModoVisual('limpo');
      falarTexto('Modo de leitura limpa ativado.');
    } else if (comando.includes('padrão') || comando.includes('padrao') || comando.includes('normal')) {
      aoMudarModoVisual('padrao');
      falarTexto('Modo visual padrão restaurado.');
    } else {
      // Se não compreendeu o comando, aciona repetição inteligente
      tratarComandoNaoEntendido(comandoBruto);
      return;
    }

    setTimeout(() => {
      setMensagemVoz(null);
      setTranscricaoAoVivo('');
    }, 4000);
  };

  const alternarMicrofone = () => {
    if (ouvindoVoz && sessaoVozRef.current) {
      if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
      sessaoVozRef.current.parar();
      sessaoVozRef.current = null;
      setOuvindoVoz(false);
      return;
    }
    iniciarEscuta();
  };


  const lerConteudoTela = () => {
    let texto = '';
    if (abaAtiva === 'painel') {
      texto = 'Você está no Painel Geral do SITRIB com indicadores fiscais e síntese analítica da SEFIN Palmas.';
    } else if (abaAtiva === 'dossie') {
      texto = 'Você está na Consulta e Dossiê Fiscal. Digite o CPF ou a inscrição do imóvel para inspecionar débitos e execuções.';
    } else if (abaAtiva === 'fila') {
      texto = 'Você está na Fila de Cobrança Max-Heap, priorizada por score de inadimplência e potencial de recuperação.';
    } else if (abaAtiva === 'multas') {
      texto = 'Você está na Revisão Humana de Multas e Anomalias de Cálculo com conformidade ao Artigo 20 da LGPD.';
    } else if (abaAtiva === 'macrorregioes') {
      texto = 'Você está no mapeamento territorial das 7 Macrorregiões Fiscais de Palmas com dados do IBGE e SEFIN.';
    } else if (abaAtiva === 'capacidade') {
      texto = 'Você está no painel de Capacidade Contributiva e Negociação com mitigação algorítmica de viés territorial.';
    } else if (abaAtiva === 'agentes') {
      texto = 'Você está no catálogo dos 4 Agentes Estritos integrados aos 4 Microsserviços com guardrails de conformidade.';
    } else if (abaAtiva === 'receitas') {
      texto = 'Você está na consulta de Receitas Reais da Prefeitura com mais de 182 mil registros e correção da armadilha contábil.';
    } else if (abaAtiva === 'simulador') {
      texto = 'Você está no Simulador de Reajuste Tributário para projeção orçamentária de alíquotas.';
    }
    falarTexto(texto);
  };

  const pararFala = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setFalando(false);
    }
  };

  return (
    <>
      {/* Barra de Acessibilidade no topo */}
      <div className="bg-slate-950 text-slate-200 border-b border-slate-800 text-xs py-1.5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Lado Esquerdo: Ferramentas de Voz e Fala */}
          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider hidden sm:inline mr-1">
              Acessibilidade:
            </span>

            {/* Botão Microfone / Comando de Voz */}
            <button
              onClick={alternarMicrofone}
              title="Ativar comando de voz (Alt + V)"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition font-medium ${
                ouvindoVoz
                  ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {ouvindoVoz ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-slate-400" />}
              <span>{ouvindoVoz ? 'Ouvindo...' : 'Comando de Voz'}</span>
            </button>

            {/* Leitor de Tela em Áudio */}
            {falando ? (
              <button
                onClick={pararFala}
                title="Parar leitura em voz alta"
                className="flex items-center gap-1 px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg border border-amber-500 transition"
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>Silenciar</span>
              </button>
            ) : (
              <button
                onClick={lerConteudoTela}
                title="Ouvir descrição da tela atual (Alt + L)"
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg transition"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ouvir Tela</span>
              </button>
            )}
          </div>

          {/* Lado Direito: Modos Visuais, Tipografia e Atalhos */}
          <div className="flex items-center space-x-2">
            {/* Seletor de Modo Visual */}
            <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-700">
              <button
                onClick={() => aoMudarModoVisual('padrao')}
                title="Modo padrão completo"
                className={`px-2 py-1 rounded-md text-[11px] transition ${
                  modoVisual === 'padrao' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Padrão
              </button>
              <button
                onClick={() => aoMudarModoVisual('limpo')}
                title="Modo simplificado para idosos e baixa visão"
                className={`px-2 py-1 rounded-md text-[11px] transition ${
                  modoVisual === 'limpo' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Limpo
              </button>
              <button
                onClick={() => aoMudarModoVisual('contraste')}
                title="Modo alto contraste para daltonismo (Alt + C)"
                className={`px-2 py-1 rounded-md text-[11px] transition flex items-center gap-1 ${
                  modoVisual === 'contraste' ? 'bg-amber-500 text-black font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3 h-3" /> Contraste
              </button>
            </div>

            {/* Ajuste de Tamanho da Fonte */}
            <div className="flex items-center bg-slate-900 rounded-lg p-0.5 border border-slate-700">
              <button
                onClick={() => aoMudarEscalaFonte(-0.1)}
                title="Diminuir texto"
                className="px-2 py-1 text-slate-400 hover:text-white text-[11px] font-bold"
              >
                A-
              </button>
              <span className="text-[10px] text-slate-500 font-mono px-1">
                {Math.round(escalaFonte * 100)}%
              </span>
              <button
                onClick={() => aoMudarEscalaFonte(0.1)}
                title="Aumentar texto"
                className="px-2 py-1 text-slate-400 hover:text-white text-[11px] font-bold"
              >
                A+
              </button>
            </div>

            {/* Modal de Atalhos de Teclado */}
            <button
              onClick={() => setModalAtalhosAberto(true)}
              title="Ver teclas de atalho (Keys)"
              className="flex items-center gap-1 px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg transition text-[11px]"
            >
              <Keyboard className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden md:inline">Atalhos (Keys)</span>
            </button>

            {/* Botão de Retorno ao Login */}
            {usuario && aoSair && (
              <button
                onClick={aoSair}
                title="Encerrar sessão e voltar à tela inicial de login"
                className="flex items-center gap-1.5 px-3 py-1 bg-red-950/80 hover:bg-red-800 text-red-200 hover:text-white border border-red-700/80 hover:border-red-500 rounded-lg transition font-semibold text-[11px] shadow-sm ml-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-red-400" />
                <span>Voltar ao Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Feedback visual de comando de voz ativo e transcrição em tempo real (Global em Todo o Site) */}
        {(ouvindoVoz || mensagemVoz || transcricaoAoVivo) && (
          <div className="max-w-7xl mx-auto mt-2 p-3 bg-gradient-to-r from-slate-900 via-neutral-900 to-slate-900 border-2 border-rose-500/60 rounded-xl text-white text-xs shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-rose-600/30 border border-rose-500 shrink-0">
                <Mic className="w-4 h-4 text-rose-400 animate-pulse" />
                {ouvindoVoz && <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-rose-400 uppercase tracking-wider text-[11px]">
                    {ouvindoVoz ? 'Navegação por Voz Ativa (Qualquer Aparelho)' : 'Comando Processado'}
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700">
                    Alt + V
                  </span>
                </div>
                <div className="mt-0.5 text-slate-200">
                  {transcricaoAoVivo ? (
                    <span className="text-amber-300 font-semibold text-sm">
                      "{transcricaoAoVivo}"
                    </span>
                  ) : (
                    <span>{mensagemVoz || 'Fale o destino: "Mapa de Palmas", "Fila de Cobrança", "Revisar Multas", "Receitas", "Dossiê"...'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {ouvindoVoz && (
                <button
                  onClick={alternarMicrofone}
                  className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs shadow transition cursor-pointer"
                >
                  Concluir & Navegar
                </button>
              )}
              <button
                onClick={() => {
                  if (sessaoVozRef.current) {
                    sessaoVozRef.current.parar();
                    sessaoVozRef.current = null;
                  }
                  setOuvindoVoz(false);
                  setMensagemVoz(null);
                  setTranscricaoAoVivo('');
                }}
                className="text-slate-400 hover:text-white p-1 rounded"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Teclas de Atalho (Keys) */}
      {modalAtalhosAberto && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold flex items-center gap-2 text-emerald-400">
                <Keyboard className="w-5 h-5" /> Teclas de Atalho do SITRIB (Keys)
              </h3>
              <button
                onClick={() => setModalAtalhosAberto(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Você pode navegar por todo o sistema sem utilizar o mouse usando as combinações de tecla abaixo:
            </p>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ir para o Painel Geral</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + 1</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ir para a Consulta e Dossiê Fiscal</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + 2</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ir para a Fila de Cobrança Max-Heap</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + 3</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ir para Macrorregiões Fiscais</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + 4</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ir para o Simulador de Tributos</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + 5</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ativar / Desativar Comando de Voz</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + V</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Ouvir resumo da tela em voz alta</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + L</kbd>
              </div>
              <div className="flex justify-between items-center p-2 bg-slate-800/60 rounded-lg border border-slate-700">
                <span>Alternar Modo de Alto Contraste (Daltonismo)</span>
                <kbd className="px-2 py-0.5 bg-slate-950 border border-slate-600 rounded text-emerald-400 font-mono">Alt + C</kbd>
              </div>
            </div>

            <button
              onClick={() => setModalAtalhosAberto(false)}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition"
            >
              Entendido e Fechar
            </button>
          </div>
        </div>
      )}
    </>
  );
};
