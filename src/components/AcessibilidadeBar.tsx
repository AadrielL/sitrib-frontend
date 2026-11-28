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
import { ApiService } from '../services/api';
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
  const processandoComandoRef = useRef<boolean>(false);

  // Inicializa e carrega a lista de vozes do navegador assim que disponíveis
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const carregarVozes = () => {
      window.speechSynthesis.getVoices();
    };
    carregarVozes();
    window.speechSynthesis.addEventListener('voiceschanged', carregarVozes);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', carregarVozes);
    };
  }, []);

  // 1. SELETOR DE VOZ FEMININA JOVEM, MODERNA E DINÂMICA
  const selecionarVozFemininaJovem = (): {
    voice: SpeechSynthesisVoice | null;
    pitch: number;
    rate: number;
  } => {
    if (!('speechSynthesis' in window)) return { voice: null, pitch: 1.12, rate: 1.08 };
    const vozes = window.speechSynthesis.getVoices();
    if (!vozes || vozes.length === 0) return { voice: null, pitch: 1.12, rate: 1.08 };

    const vozesPt = vozes.filter((v) =>
      v.lang.replace('_', '-').toLowerCase().startsWith('pt')
    );

    const nomesMasculinos = [
      'felipe',
      'yuri',
      'daniel',
      'antonio',
      'antônio',
      'male',
      'homem',
      'ricardo',
      'helio',
      'hélio',
      'pedro',
      'lucas',
    ];
    const naoEhMasculino = (v: SpeechSynthesisVoice) =>
      !nomesMasculinos.some((m) => v.name.toLowerCase().includes(m));

    // Nível 1: Vozes neurais femininas jovens consagradas (Google, Francisca Online, Thalita, Letícia, Luciana, Camila)
    const vozNeuralJovem = vozesPt.find(
      (v) =>
        naoEhMasculino(v) &&
        (v.name.toLowerCase().includes('google português') ||
          v.name.toLowerCase().includes('google pt-br') ||
          v.name.toLowerCase().includes('francisca') ||
          v.name.toLowerCase().includes('thalita') ||
          v.name.toLowerCase().includes('leticia') ||
          v.name.toLowerCase().includes('letícia') ||
          v.name.toLowerCase().includes('luciana') ||
          v.name.toLowerCase().includes('camila') ||
          v.name.toLowerCase().includes('vitoria') ||
          v.name.toLowerCase().includes('vitória') ||
          v.name.toLowerCase().includes('giovanna') ||
          v.name.toLowerCase().includes('brenda') ||
          (v.name.toLowerCase().includes('natural') &&
            !v.name.toLowerCase().includes('maria')))
    );

    if (vozNeuralJovem) {
      return { voice: vozNeuralJovem, pitch: 1.12, rate: 1.08 };
    }

    // Nível 2: Qualquer voz feminina que não seja a clássica Maria idosa
    const vozFemininaModerna = vozesPt.find(
      (v) =>
        naoEhMasculino(v) &&
        !v.name.toLowerCase().includes('maria') &&
        (v.name.toLowerCase().includes('female') ||
          v.name.toLowerCase().includes('mulher') ||
          v.name.toLowerCase().includes('online'))
    );

    if (vozFemininaModerna) {
      return { voice: vozFemininaModerna, pitch: 1.14, rate: 1.08 };
    }

    // Nível 3: Qualquer voz em português que não seja masculina nem Maria
    const vozSemMaria = vozesPt.find(
      (v) => naoEhMasculino(v) && !v.name.toLowerCase().includes('maria')
    );

    if (vozSemMaria) {
      return { voice: vozSemMaria, pitch: 1.16, rate: 1.10 };
    }

    // Nível 4: Fallback caso o SO só disponha de Microsoft Maria
    // Ajusta o pitch para 1.25 e velocidade para 1.12 para eliminar o tom idoso e soar jovem e nítida
    const vozMaria =
      vozesPt.find((v) => v.name.toLowerCase().includes('maria')) || vozesPt[0] || null;

    return { voice: vozMaria, pitch: 1.25, rate: 1.12 };
  };

  // Executa a fala com o perfil jovem da assistente
  const falarTexto = (texto: string, aoTerminar?: () => void) => {
    if (!('speechSynthesis' in window) || !texto) {
      aoTerminar?.();
      return;
    }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'pt-BR';

    const { voice, pitch, rate } = selecionarVozFemininaJovem();
    if (voice) {
      utterance.voice = voice;
    }
    utterance.pitch = pitch;
    utterance.rate = rate;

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

  // 2. CONTROLE DA ESCUTA CONTÍNUA
  const iniciarEscuta = () => {
    if (processandoComandoRef.current) return;
    if (sessaoVozRef.current && sessaoVozRef.current.estaGravando()) {
      sessaoVozRef.current.parar();
    }
    ultimaTranscricaoRef.current = '';

    const sessao = iniciarCapturaVozUniversal({
      aoIniciar: () => {
        setOuvindoVoz(true);
        setMensagemVoz('Agente Guia SITRIB ativo • Ouvindo comandos...');
      },
      aoProgresso: (texto) => {
        ultimaTranscricaoRef.current = texto;
        setTranscricaoAoVivo(texto);
        renovarTimerSilencio();
      },
      aoConcluir: (textoFinal) => {
        if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
        const texto = (textoFinal || ultimaTranscricaoRef.current || '').trim();
        if (texto) {
          processarComandoVoz(texto);
        } else {
          // Se não houve fala (silêncio), apenas reinicia suavemente a escuta contínua sem avisos chatos
          reiniciarEscutaSilenciosa();
        }
      },
      aoErro: () => {
        if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
        reiniciarEscutaSilenciosa();
      },
    });

    sessaoVozRef.current = sessao;
  };

  const renovarTimerSilencio = () => {
    if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
    timerInatividadeRef.current = setTimeout(() => {
      // 5 segundos de silêncio após falar: encerra e processa o que ouviu
      if (sessaoVozRef.current && sessaoVozRef.current.estaGravando()) {
        const texto = ultimaTranscricaoRef.current.trim();
        sessaoVozRef.current.parar();
        sessaoVozRef.current = null;
        if (texto) {
          processarComandoVoz(texto);
        } else {
          reiniciarEscutaSilenciosa();
        }
      }
    }, 5000);
  };

  const reiniciarEscutaSilenciosa = () => {
    if (processandoComandoRef.current) return;
    setOuvindoVoz(true);
    setTranscricaoAoVivo('');
    setTimeout(() => {
      if (!processandoComandoRef.current) {
        iniciarEscuta();
      }
    }, 600);
  };

  // 3. PROCESSAMENTO INTELIGENTE PELO AGENTE GUIA SITRIB COM GEMINI
  const processarComandoVoz = async (comandoBruto: string) => {
    const comando = comandoBruto.trim();
    if (!comando) return;

    processandoComandoRef.current = true;
    setTranscricaoAoVivo(comando);
    setMensagemVoz(`Processando com Agente Guia: "${comando}"`);

    try {
      const guiaResp = await ApiService.consultarGuiaNavegacaoVoz(comando, abaAtiva);

      // CASO 1: USUÁRIO PEDIU PARA DESATIVAR
      if (guiaResp.deve_desativar) {
        if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
        if (sessaoVozRef.current) sessaoVozRef.current.parar();
        sessaoVozRef.current = null;
        setOuvindoVoz(false);
        setTranscricaoAoVivo('');
        setMensagemVoz('Comando de voz desativado pelo usuário.');
        falarTexto(guiaResp.resposta_falada, () => {
          processandoComandoRef.current = false;
        });
        return;
      }

      // CASO 2: NAVEGAÇÃO ENTRE ABAS
      if (guiaResp.acao === 'NAVEGAR' && guiaResp.aba_destino) {
        aoMudarAba(guiaResp.aba_destino as AbaNavegacao);
        setMensagemVoz(`Navegando: ${guiaResp.resposta_falada}`);
        falarTexto(guiaResp.resposta_falada, () => {
          processandoComandoRef.current = false;
          // Continua ouvindo após a ação
          reiniciarEscutaSilenciosa();
        });
        return;
      }

      // CASO 3: EXPLICAÇÃO, INSTRUÇÕES OU CONSULTA GERAL
      if (guiaResp.resposta_falada) {
        setMensagemVoz(guiaResp.resposta_falada);
        falarTexto(guiaResp.resposta_falada, () => {
          processandoComandoRef.current = false;
          // Continua ouvindo após a explicação
          reiniciarEscutaSilenciosa();
        });
        return;
      }
    } catch (err) {
      console.warn('Erro ao processar comando com Agente Guia:', err);
    }

    processandoComandoRef.current = false;
    reiniciarEscutaSilenciosa();
  };

  // 4. ATIVAÇÃO POR PADRÃO
  useEffect(() => {
    const timerAuto = setTimeout(() => {
      iniciarEscuta();
    }, 1200);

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

  const alternarMicrofone = () => {
    if (ouvindoVoz) {
      if (timerInatividadeRef.current) clearTimeout(timerInatividadeRef.current);
      if (sessaoVozRef.current) sessaoVozRef.current.parar();
      sessaoVozRef.current = null;
      setOuvindoVoz(false);
      setMensagemVoz('Comando de voz desativado.');
      falarTexto('Comando de voz desativado.');
      return;
    }
    processandoComandoRef.current = false;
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

        {/* Feedback visual do Agente Guia SITRIB (Global em Todo o Site) */}
        {(ouvindoVoz || mensagemVoz || transcricaoAoVivo) && (
          <div className="max-w-7xl mx-auto mt-2 p-3 bg-gradient-to-r from-slate-900 via-neutral-900 to-slate-900 border-2 border-[#7f1d1d]/80 rounded-xl text-white text-xs shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-[#7f1d1d]/40 border border-[#7f1d1d] shrink-0">
                <Mic className="w-4 h-4 text-rose-300 animate-pulse" />
                {ouvindoVoz && <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-rose-300 uppercase tracking-wider text-[11px]">
                    {ouvindoVoz ? 'Agente Guia SITRIB Ativo • Ouvindo Comandos' : 'Agente Guia SITRIB'}
                  </span>
                  <span className="text-[10px] bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded border border-slate-700">
                    Diga "Desativar comando de voz" para desligar
                  </span>
                </div>
                <div className="mt-1 text-slate-200">
                  {transcricaoAoVivo ? (
                    <span className="text-amber-300 font-semibold text-sm">
                      "{transcricaoAoVivo}"
                    </span>
                  ) : (
                    <span className="text-slate-300">
                      {mensagemVoz || 'Peça para navegar ("Abrir mapa", "Fila", "Multas", "Receitas") ou pergunte sobre as abas e os agentes.'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                onClick={() => {
                  falarTexto(
                    'Olá! Sou o Guia SITRIB. Posso te levar para o Mapa de Palmas, a Fila de Cobrança, a Revisão de Multas, o Dossiê do Contribuinte ou as Receitas Municipais. Você gostaria de conhecer alguma dessas áreas ou entender como nossos 4 agentes de inteligência artificial atuam?'
                  );
                }}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] transition cursor-pointer"
                title="Pedir instruções de como o sistema funciona"
              >
                Instruções & Ajuda
              </button>

              <button
                onClick={() => {
                  alternarMicrofone();
                }}
                className="px-3 py-1 bg-neutral-800 hover:bg-red-900/80 text-rose-300 hover:text-white border border-neutral-700 rounded-lg text-xs font-semibold shadow transition cursor-pointer"
                title="Desativar comando de voz"
              >
                Desativar Voz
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
