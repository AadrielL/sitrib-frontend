import React, { useState, useEffect, useRef } from 'react';
import {
  RefreshCw,
  BrainCircuit,
  Flame,
  Send,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Bot,
  User,
  Building2,
  CheckCircle2,
  Lightbulb,
  Cog,
  Eye,
  ShieldAlert,
  FileText,
  Sparkles,
  Mic,
  MicOff,
} from 'lucide-react';
import { ApiService } from '../services/api';
import { MapaPalmasReal } from '../components/MapaPalmasReal';
import { CardsImoveisAnalitico } from '../components/CardsImoveisAnalitico';
import { iniciarCapturaVozUniversal } from '../utils/gravadorVoz';
import type { SessaoGravacao } from '../utils/gravadorVoz';

type ModoNavegacao = 'mapa_calor' | 'graficos_projecoes' | 'console_dados' | 'chat_ia';

interface IndicadorChat {
  rotulo: string;
  valor: string;
  tipo?: string;
  descricao?: string;
}

interface CardChat {
  tipo: string;
  titulo: string;
  badge?: string;
  destaque_rotulo?: string;
  destaque_valor?: string;
  itens?: Array<{ chave: string; valor: string }>;
  parecer?: string;
}

interface MensagemChat {
  id: string;
  remetente: 'usuario' | 'ia';
  texto: string;
  hora: string;
  relatorioTecnico?: any;
  cicloReact?: any;
  indicadores?: IndicadorChat[];
  cards?: CardChat[];
}

export const MacrorregioesView: React.FC = () => {
  const [modoAtivo, setModoAtivo] = useState<ModoNavegacao>('mapa_calor');
  const [carregando, setCarregando] = useState(false);
  const [dadosProjecoes, setDadosProjecoes] = useState<any>(null);
  const [metricasRegionais, setMetricasRegionais] = useState<any>(null);
  const [anoSelecionado, setAnoSelecionado] = useState<number>(2026);

  // Estados do Chatbot IA
  const [mensagensChat, setMensagensChat] = useState<MensagemChat[]>([
    {
      id: '1',
      remetente: 'ia',
      texto:
        'Olá! Sou o Assistente de Inteligência Fiscal do SITRIB Palmas. Estou conectado aos dados consolidados de receitas e débitos de Palmas para auxiliar na análise territorial, na identificação da capacidade contributiva e no apoio a propostas justas de conciliação tributária.',
      hora: 'Agora',
      cicloReact: {
        etapa_1_validacao_parametros: {
          titulo: '1. Identificação de Escopo',
          intencao_detectada: 'Inicialização do Atendimento',
          parametros_extraidos: {
            escopo: '7 Macrorregiões Fiscais de Palmas',
            base_receitas: 'Arrecadação Municipal Oficial',
            seguranca_lgpd: 'Sigilo Fiscal & Proteção de Dados (LGPD)',
          },
          status_validacao: 'CONCLUÍDO',
          lgpd_conformidade: 'Conforme Art. 6º da Lei 13.709/2018',
        },
        etapa_2_pensamento_inicial: {
          titulo: '2. Hipótese & Pensamento do Agente (Thought)',
          pensamento_raciocinio:
            'Para responder com rigor técnico e justiça fiscal, cruzamos o Valor Venal dos imóveis com a renda domiciliar do IBGE, priorizando soluções de adimplemento e evitando o ajuizamento contra famílias vulneráveis.',
          criterio_tributario_aplicado: 'Capacidade Contributiva (Art. 145 §1º CF) & Vedação ao Confisco (Art. 150 IV CF)',
        },
        etapa_3_acao_ferramenta: {
          titulo: '3. Procedimento Executado (Action)',
          ferramenta_executada: 'Diagnóstico Territorial & Capacidade de Pagamento',
          argumentos_passados: { foco: 'PANORAMA_TERRITORIAL_PALMAS' },
        },
        etapa_4_observacao_dados: {
          titulo: '4. Dados Fatuais Observados (Observation)',
          sintese_dados_reais:
            'Estoque da dívida ativa auditado: R$ 1.084.481,25. Regiões de alta renda concentram 75% do montante financeiro, enquanto os setores populares demandam condições facilitadas via REFIS Social.',
        },
        etapa_5_pensamento_revisao_critica: {
          titulo: '5. Revisão Crítica & Salvaguardas Éticas (Review)',
          analise_critica_e_ajuste:
            'Diretriz homologada: proteger contribuintes de baixa renda com parcelas acessíveis de até 10% da renda, e focar a cobrança extrajudicial nos grandes devedores de alto padrão com liquidez patrimonial comprovada.',
          status_human_in_the_loop: 'Decisão orientativa sujeita à homologação da autoridade fiscal',
        },
        etapa_6_resposta_fundamentada: {
          titulo: '6. Parecer Final Fundamentado (Final Grounded Answer)',
          resumo_conclusao: 'Ambiente ReAct inicializado e pronto para auditoria interativa.',
        },
      },
    },
  ]);
  const [inputChat, setInputChat] = useState<string>('');
  const [enviandoChat, setEnviandoChat] = useState<boolean>(false);
  const [gravandoVoz, setGravandoVoz] = useState<boolean>(false);
  const [sessaoVoz, setSessaoVoz] = useState<SessaoGravacao | null>(null);
  const [statusVoz, setStatusVoz] = useState<string>('');
  const timerInatividadeChatRef = useRef<any>(null);
  // ReAct recolhido por padrão para manter a tela limpa e focar no texto da resposta
  const [reactExpandidoIds, setReactExpandidoIds] = useState<Record<string, boolean>>({});

  const alternarExpansaoReact = (msgId: string) => {
    setReactExpandidoIds((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const renovarTimerChat = (sessaoAtiva: SessaoGravacao) => {
    if (timerInatividadeChatRef.current) clearTimeout(timerInatividadeChatRef.current);
    timerInatividadeChatRef.current = setTimeout(() => {
      // 5 segundos sem nova fala: autoexecuta e envia
      if (sessaoAtiva && sessaoAtiva.estaGravando()) {
        sessaoAtiva.parar();
      }
    }, 5000);
  };

  const handleAlternarGravacaoVoz = () => {
    if (gravandoVoz && sessaoVoz) {
      if (timerInatividadeChatRef.current) clearTimeout(timerInatividadeChatRef.current);
      sessaoVoz.parar();
      setSessaoVoz(null);
      setGravandoVoz(false);
      setStatusVoz('');
      return;
    }

    const sessao = iniciarCapturaVozUniversal({
      aoIniciar: () => {
        setGravandoVoz(true);
        setStatusVoz('Ouvindo áudio... Fale agora.');
        renovarTimerChat(sessao);
      },
      aoProgresso: (texto) => {
        setInputChat(texto);
        setStatusVoz('Identificando fala (5s de silêncio para autoenviar)...');
        renovarTimerChat(sessao);
      },
      aoConcluir: (textoFinal) => {
        if (timerInatividadeChatRef.current) clearTimeout(timerInatividadeChatRef.current);
        setGravandoVoz(false);
        setSessaoVoz(null);
        setStatusVoz('');
        if (textoFinal && textoFinal.trim()) {
          setInputChat(textoFinal.trim());
          handleEnviarMensagem(textoFinal.trim());
        }
      },
      aoErro: (msg) => {
        if (timerInatividadeChatRef.current) clearTimeout(timerInatividadeChatRef.current);
        setGravandoVoz(false);
        setSessaoVoz(null);
        setStatusVoz('');
        alert(msg);
      },
    });
    setSessaoVoz(sessao);
  };

  const carregarDadosCompletos = async () => {
    setCarregando(true);
    try {
      const [respProj, respRegioes] = await Promise.all([
        ApiService.obterProjecoesFuturasESolucao(),
        ApiService.obterMacrorregioes(),
      ]);
      setDadosProjecoes(respProj);
      setMetricasRegionais(respRegioes);
    } catch (err) {
      console.error('Falha ao carregar dados territoriais e projeções:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarDadosCompletos();
  }, []);

  const mapaCalor = dadosProjecoes?.mapa_calor_territorial || [];
  const projecoes = dadosProjecoes?.projecoes_anuais || [];
  const registrosAmostra = dadosProjecoes?.amostra_cruzamento_indicadores || [];
  const projecaoAnoAtual = projecoes.find((p: any) => p.ano === anoSelecionado) || projecoes[0];

  // Envio de mensagem para o Chatbot IA
  const handleEnviarMensagem = async (textoPergunta?: string) => {
    const texto = (textoPergunta || inputChat).trim();
    if (!texto || enviandoChat) return;

    const novaMensagemUsuario: MensagemChat = {
      id: String(Date.now()),
      remetente: 'usuario',
      texto,
      hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMensagensChat((prev) => [...prev, novaMensagemUsuario]);
    setInputChat('');
    setEnviandoChat(true);

    try {
      const resp = await ApiService.enviarMensagemChatIA(texto);
      const novaId = String(Date.now() + 1);
      const novaMensagemIA: MensagemChat = {
        id: novaId,
        remetente: 'ia',
        texto: resp.resposta,
        hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        relatorioTecnico: resp.relatorio_tecnico,
        cicloReact: resp.ciclo_react,
        indicadores: resp.indicadores,
        cards: resp.cards,
      };
      setMensagensChat((prev) => [...prev, novaMensagemIA]);
      setReactExpandidoIds((prev) => ({ ...prev, [novaId]: true }));
    } catch {
      const novaId = String(Date.now() + 1);
      const msgErro: MensagemChat = {
        id: novaId,
        remetente: 'ia',
        texto:
          'Não foi possível consultar o modelo neste momento. No entanto, com base nas 7 macrorregiões auditadas, a recomendação prioritária é aplicar o REFIS Social com até 95% de isenção de juros nas regiões vulneráveis e conciliação com 20% de entrada no Plano Diretor.',
        hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      };
      setMensagensChat((prev) => [...prev, msgErro]);
    } finally {
      setEnviandoChat(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      {/* 1. Cabeçalho da Ferramenta */}
      <div className="border-b border-neutral-200 pb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7f1d1d]" />
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-800">
              Inteligência Territorial & Fiscal • Palmas/TO
            </span>
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">
            Mapa Territorial de Palmas, Indicadores & Assistente Fiscal
          </h1>
          <p className="text-xs text-neutral-600">
            Cruzamento do valor venal dos imóveis com a renda domiciliar do IBGE nas 7 macrorregiões da capital, identificando áreas de vulnerabilidade social e setores de alta capacidade financeira.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right hidden sm:block">
            <div className="text-[10px] uppercase font-bold text-neutral-400">Base Integrada</div>
            <div className="text-xs font-bold text-neutral-900 font-mono">Arrecadação Municipal Oficial</div>
          </div>
          <button
            onClick={carregarDadosCompletos}
            disabled={carregando}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-neutral-900 text-white rounded hover:bg-neutral-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
            <span>{carregando ? 'Atualizando...' : 'Recarregar'}</span>
          </button>
        </div>
      </div>

      {/* 2. Barra de Navegação entre as Ferramentas */}
      <div className="flex border-b border-neutral-200 gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        <button
          onClick={() => setModoAtivo('mapa_calor')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            modoAtivo === 'mapa_calor'
              ? 'border-[#7f1d1d] text-[#7f1d1d] bg-neutral-50'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600" />
          <span>Mapa <span className="hidden sm:inline">Territorial & Calor</span></span>
        </button>

        <button
          onClick={() => setModoAtivo('graficos_projecoes')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            modoAtivo === 'graficos_projecoes'
              ? 'border-[#7f1d1d] text-[#7f1d1d] bg-neutral-50'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-700" />
          <span>Projeções <span className="hidden sm:inline">Quinquenais</span></span>
        </button>

        <button
          onClick={() => setModoAtivo('console_dados')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            modoAtivo === 'console_dados'
              ? 'border-neutral-900 text-neutral-900 bg-neutral-50'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-700" />
          <span>Imóveis <span className="hidden sm:inline">& Médias PGV</span></span>
        </button>

        <button
          onClick={() => setModoAtivo('chat_ia')}
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            modoAtivo === 'chat_ia'
              ? 'border-neutral-900 text-neutral-900 bg-neutral-50'
              : 'border-transparent text-neutral-600 hover:text-neutral-900'
          }`}
        >
          <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7f1d1d]" />
          <span>Assistente IA <span className="hidden sm:inline">Tributário</span></span>
        </button>
      </div>

            {/* =========================================================================
          FERRAMENTA 1: MAPA GEOGRÁFICO REAL DE PALMAS (LEAFLET / OPENSTREETMAP)
      ========================================================================= */}
      {modoAtivo === 'mapa_calor' && (
        <div className="space-y-4">
          <MapaPalmasReal
            regioesCalculadas={metricasRegionais?.regioes}
            aoAbrirChatbot={(regiaoNome) => {
              handleEnviarMensagem(`Qual a estratégia recomendada pela IA para a região ${regiaoNome}?`);
              setModoAtivo('chat_ia');
            }}
          />
        </div>
      )}

      {/* =========================================================================
          FERRAMENTA 2: GRÁFICOS ANALÍTICOS & PROGRESSÃO FUTURA (5 ANOS) & PROGRESSÃO FUTURA (5 ANOS)
      ========================================================================= */}
      {modoAtivo === 'graficos_projecoes' && (
        <div className="space-y-6">
          {/* Cartões Síntese do Ganho de 5 Anos */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="p-4 bg-white border border-neutral-300 rounded shadow-sm">
              <div className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Ganho Incremental Acumulado
              </div>
              <div className="text-xl font-bold font-mono text-[#7f1d1d] mt-1">
                +R$ {(184907.54).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Recuperação adicional frente ao modelo tradicional.
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 rounded shadow-sm">
              <div className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Redução da Dívida Ativa
              </div>
              <div className="text-xl font-bold font-mono text-neutral-900 mt-1">
                -73.6%
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Estoque cai de R$ 1,08M para R$ 286k.
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 rounded shadow-sm">
              <div className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Taxa de Adimplência
              </div>
              <div className="text-xl font-bold font-mono text-emerald-800 mt-1">
                89.0%
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Vs. 17.5% no modelo tradicional sem IA.
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 rounded shadow-sm">
              <div className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Economia Processual
              </div>
              <div className="text-xl font-bold font-mono text-neutral-800 mt-1">
                R$ 2.250.000,00
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Custas judiciais e cartorárias evitadas.
              </p>
            </div>
          </div>

          {/* Gráfico 1: Comparativo Visual de Arrecadação 5 Anos (Barras Duplas 2026-2030) */}
          <div className="bg-white border border-neutral-300 rounded p-5 shadow-sm space-y-4">
            <div className="border-b border-neutral-200 pb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  Gráfico Comparativo: Arrecadação Anual (Cenário Inercial vs. Solução Proposta pela IA)
                </h3>
                <p className="text-xs text-neutral-500">
                  Valores anuais em milhares de reais (R$ mil) demonstrando a antecipação de caixa nos anos 1 e 2.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-neutral-400 rounded-sm" />
                  <span className="text-neutral-600">Inercial (Status Quo)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#7f1d1d] rounded-sm" />
                  <span className="text-[#7f1d1d] font-bold">Solução IA (REFIS + Conciliação)</span>
                </div>
              </div>
            </div>

            {/* Barras do Gráfico */}
            <div className="grid grid-cols-5 gap-4 pt-4">
              {projecoes.map((p: any) => {
                const maxValor = 360000;
                const altInercial = Math.round((p.cenario_inercial.arrecadacao_anual / maxValor) * 160);
                const altSolucao = Math.round((p.cenario_solucao_ia.arrecadacao_anual / maxValor) * 160);
                const selecionado = anoSelecionado === p.ano;

                return (
                  <div
                    key={p.ano}
                    onClick={() => setAnoSelecionado(p.ano)}
                    className={`cursor-pointer p-3 rounded border text-center transition-all ${
                      selecionado ? 'border-neutral-900 bg-neutral-50 shadow-sm' : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="text-xs font-bold text-neutral-800 mb-2">{p.periodo}</div>
                    <div className="h-44 flex items-end justify-center gap-2 border-b border-neutral-300 pb-1">
                      {/* Barra Inercial */}
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-neutral-500 font-mono mb-1">
                          {(p.cenario_inercial.arrecadacao_anual / 1000).toFixed(0)}k
                        </span>
                        <div
                          style={{ height: `${altInercial}px` }}
                          className="w-6 bg-neutral-400 rounded-t"
                          title={`Inercial: R$ ${p.cenario_inercial.arrecadacao_anual.toFixed(2)}`}
                        />
                      </div>

                      {/* Barra Solução IA */}
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] text-[#7f1d1d] font-mono font-bold mb-1">
                          {(p.cenario_solucao_ia.arrecadacao_anual / 1000).toFixed(0)}k
                        </span>
                        <div
                          style={{ height: `${altSolucao}px` }}
                          className="w-6 bg-[#7f1d1d] rounded-t shadow-sm"
                          title={`Solução IA: R$ ${p.cenario_solucao_ia.arrecadacao_anual.toFixed(2)}`}
                        />
                      </div>
                    </div>

                    <div className="mt-2 text-[11px] text-neutral-600 font-mono">
                      Ganho: <strong className="text-[#7f1d1d]">+{((p.cenario_solucao_ia.ganho_incremental_reais) / 1000).toFixed(0)}k</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            {projecaoAnoAtual && (
              <div className="mt-3 p-3 bg-neutral-50 rounded border border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-500">Ano em Detalhe:</span>
                  <div className="font-bold text-neutral-900">{projecaoAnoAtual.periodo}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-500">Arrecadação Solução IA:</span>
                  <div className="font-bold text-emerald-800 font-mono">
                    R$ {projecaoAnoAtual.cenario_solucao_ia.arrecadacao_anual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-500">Dívida Ativa Restante:</span>
                  <div className="font-bold text-neutral-900 font-mono">
                    R$ {projecaoAnoAtual.cenario_solucao_ia.estoque_divida_restante.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-neutral-500">Taxa de Adimplência:</span>
                  <div className="font-bold text-emerald-800 font-mono">
                    {projecaoAnoAtual.cenario_solucao_ia.taxa_adimplencia_pct}%
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Gráfico 2: Distribuição do Débito por Macrorregião (Barras Horizontais) */}
          <div className="bg-white border border-neutral-300 rounded p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2">
              Concentração Territorial da Dívida Ativa de Palmas (Distribuição %)
            </h3>
            <div className="space-y-2.5 pt-2">
              {mapaCalor.map((reg: any) => {
                const totalGeral = dadosProjecoes?.montante_total_analisado || 1084481.25;
                const pct = ((reg.debito_total_regiao / totalGeral) * 100).toFixed(1);

                return (
                  <div key={reg.codigo} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-800">{reg.nome}</span>
                      <span className="font-mono text-neutral-700">
                        R$ {reg.debito_total_regiao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden border border-neutral-200">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(Number(pct), 1.5)}%`,
                          backgroundColor: reg.cor_termica || '#7f1d1d',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

            {/* =========================================================================
          FERRAMENTA 3: PAINEL REGIONAL (MÉDIAS E TOTAIS) & CARDS ANALÍTICOS
      ========================================================================= */}
      {modoAtivo === 'console_dados' && (
        <div className="space-y-6">
          {/* 1. Cards de Médias e Totais Consolidados de Palmas (182.808 Imóveis) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 bg-white border border-neutral-300 border-t-4 border-t-[#7f1d1d] rounded shadow-sm">
              <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Valor Venal Médio (Palmas)
              </span>
              <div className="text-xl font-bold font-mono text-neutral-900 mt-1">
                {(metricasRegionais?.media_venal_municipio ?? 490653.24).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Total imobiliário: {((metricasRegionais?.total_venal_municipio ?? 89695337600) / 1e9).toFixed(2)} bilhões de reais
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 border-t-4 border-t-neutral-900 rounded shadow-sm">
              <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Dívida Ativa Média / Imóvel
              </span>
              <div className="text-xl font-bold font-mono text-neutral-900 mt-1">
                {(metricasRegionais?.media_divida_municipio ?? 8359.36).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Estoque consolidado: {((metricasRegionais?.total_divida_municipio ?? 1528157649.48) / 1e9).toFixed(2)} bilhões de reais
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 border-t-4 border-t-amber-600 rounded shadow-sm">
              <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Maior Concentração de Débito
              </span>
              <div className="text-xl font-bold font-mono text-[#7f1d1d] mt-1">
                Plano Diretor Sul
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Concentra 49,34% de todo o valor em aberto da capital
              </p>
            </div>

            <div className="p-4 bg-white border border-neutral-300 border-t-4 border-t-emerald-700 rounded shadow-sm">
              <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                Prioridade de Proteção Social
              </span>
              <div className="text-xl font-bold font-mono text-emerald-800 mt-1">
                Região Sul (Taquaralto)
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Renda média R$ 1.850 • Foco no IPTU Social (Lei 1.954)
              </p>
            </div>
          </div>

          {/* 2. Tabela Comparativa Analítica das Macrorregiões Fiscais */}
          {metricasRegionais?.regioes && (
            <div className="bg-white border border-neutral-300 rounded shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-neutral-100 border-b border-neutral-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Demonstrativo Oficial de Médias e Totais por Região de Palmas
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Mapeamento integral das macrorregiões sobre a base de 182.808 imóveis e títulos tributários.
                  </p>
                </div>
                <span className="text-[11px] font-mono font-bold bg-neutral-900 text-amber-300 px-2.5 py-1 rounded">
                  182.808 Imóveis Auditados
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 text-neutral-700 uppercase border-b border-neutral-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">Macrorregião</th>
                      <th className="px-4 py-3 font-bold text-right">Imóveis (% Total)</th>
                      <th className="px-4 py-3 font-bold text-right">Valor Venal Médio</th>
                      <th className="px-4 py-3 font-bold text-right">Valor Venal Total</th>
                      <th className="px-4 py-3 font-bold text-right">Dívida Média</th>
                      <th className="px-4 py-3 font-bold text-right">Dívida Total (% Estoque)</th>
                      <th className="px-4 py-3 font-bold text-center">Renda IBGE</th>
                      <th className="px-4 py-3 font-bold text-center">Vulnerabilidade</th>
                      <th className="px-4 py-3 font-bold text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {metricasRegionais.regioes.map((reg: any) => (
                      <tr key={reg.codigo} className="hover:bg-neutral-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: reg.cor }}
                            />
                            <div>
                              <div className="font-bold text-neutral-900">{reg.nome}</div>
                              <div className="text-[10px] text-neutral-500">{reg.perfil_economico}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-neutral-800">
                          {reg.total_imoveis.toLocaleString('pt-BR')}
                          <span className="text-[10px] text-neutral-500 block">
                            {reg.participacao_imoveis_pct}% de Palmas
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-neutral-900">
                          {reg.media_valor_venal.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-neutral-700">
                          {(reg.total_valor_venal / 1e9).toFixed(2)} bi
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#7f1d1d]">
                          {reg.media_divida.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-neutral-950">
                          {(reg.total_divida / 1e6).toFixed(1)}M
                          <span className="text-[10px] text-[#7f1d1d] block font-semibold">
                            {reg.participacao_divida_pct}% do total
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono text-neutral-700">
                          R$ {reg.renda_media_ibge.toFixed(0)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              reg.vulnerabilidade === 'ALTA'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : reg.vulnerabilidade === 'MEDIA_ALTA'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : reg.vulnerabilidade === 'MEDIA'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            }`}
                          >
                            {reg.vulnerabilidade}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => {
                              handleEnviarMensagem(`Qual a estratégia tributária e de cobrança para ${reg.nome}?`);
                              setModoAtivo('chat_ia');
                            }}
                            className="px-2.5 py-1 bg-neutral-900 hover:bg-[#7f1d1d] text-white rounded text-[10px] font-semibold transition-colors cursor-pointer"
                          >
                            Auditar IA
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. Cards Individuais com Filtros e Paginação */}
          <CardsImoveisAnalitico
            registros={registrosAmostra}
            aoConsultarNoChatbot={(pergunta) => {
              handleEnviarMensagem(pergunta);
              setModoAtivo('chat_ia');
            }}
          />
        </div>
      )}

      {/* =========================================================================
          FERRAMENTA 4: CHATBOT DO AGENTE DE IA & MÉTRICAS DO MODELO & MÉTRICAS DO MODELO
      ========================================================================= */}
      {modoAtivo === 'chat_ia' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-neutral-300 rounded-lg p-5 shadow-sm">
          {/* Coluna Esquerda: O CHATBOT EM TEMPO REAL */}
          <div className="lg:col-span-8 flex flex-col h-[650px] border border-neutral-300 rounded-lg overflow-hidden bg-neutral-50">
            {/* Header do Chat */}
            <div className="p-3 bg-neutral-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider">
                    Assistente Fiscal & Tributário ReAct (SITRIB Palmas)
                  </h3>
                  <p className="text-[10px] text-neutral-400">
                    Ciclo auditável: Validar Parâmetros ➔ Pensar ➔ Agir ➔ Observar ➔ Revisar ➔ Fundamentar
                  </p>
                </div>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Agente Online" />
            </div>

            {/* Mensagens do Chat */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {mensagensChat.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2.5 ${m.remetente === 'usuario' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.remetente === 'ia' && (
                    <div className="w-7 h-7 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center shrink-0 text-xs font-bold">
                      IA
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-lg p-3 text-xs leading-relaxed shadow-sm ${
                      m.remetente === 'usuario'
                        ? 'bg-[#7f1d1d] text-white rounded-br-none border border-[#991b1b]'
                        : 'bg-white text-neutral-900 border border-neutral-200 rounded-bl-none'
                    }`}
                  >
                    {/* Se tiver ciclo ReAct, mostra o componente expansível */}
                    {m.remetente === 'ia' && m.cicloReact && (
                      <div className="mb-2.5">
                        <button
                          type="button"
                          onClick={() => alternarExpansaoReact(m.id)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded text-[11px] font-semibold text-neutral-800 transition-colors"
                        >
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Raciocínio Auditável do Agente (Ciclo ReAct)</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-neutral-600">
                            <span>{reactExpandidoIds[m.id] ? 'Recolher' : 'Ver 6 Passos'}</span>
                            {reactExpandidoIds[m.id] ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </div>
                        </button>

                        {reactExpandidoIds[m.id] && (
                          <div className="mt-2 p-3 bg-neutral-50 border border-neutral-300 rounded-md text-[11px] space-y-2.5">
                            {/* Etapa 1 */}
                            <div className="border-l-2 border-emerald-600 pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>1. Validação & Higienização de Parâmetros de Entrada</span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                                <span className="bg-white border border-neutral-300 px-1.5 py-0.5 rounded text-neutral-700">
                                  <strong>Intenção:</strong> {m.cicloReact.etapa_1_validacao_parametros?.intencao_detectada}
                                </span>
                                {m.cicloReact.etapa_1_validacao_parametros?.parametros_extraidos?.regiao_alvo && (
                                  <span className="bg-white border border-neutral-300 px-1.5 py-0.5 rounded text-neutral-700">
                                    <strong>Região:</strong> {m.cicloReact.etapa_1_validacao_parametros.parametros_extraidos.regiao_alvo}
                                  </span>
                                )}
                                {m.cicloReact.etapa_1_validacao_parametros?.parametros_extraidos?.faixa_venal_imovel && (
                                  <span className="bg-white border border-neutral-300 px-1.5 py-0.5 rounded text-neutral-700">
                                    <strong>Faixa:</strong> {m.cicloReact.etapa_1_validacao_parametros.parametros_extraidos.faixa_venal_imovel}
                                  </span>
                                )}
                                <span className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-1.5 py-0.5 rounded font-medium">
                                  🛡️ {m.cicloReact.etapa_1_validacao_parametros?.lgpd_conformidade || 'Blind Inference LGPD'}
                                </span>
                              </div>
                            </div>

                            {/* Etapa 2 */}
                            <div className="border-l-2 border-amber-600 pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>2. Hipótese & Pensamento Inicial (Thought)</span>
                              </div>
                              <p className="mt-0.5 text-neutral-700 italic leading-snug">
                                "{m.cicloReact.etapa_2_pensamento_inicial?.pensamento_raciocinio}"
                              </p>
                            </div>

                            {/* Etapa 3 */}
                            <div className="border-l-2 border-blue-600 pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                                <Cog className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span>3. Ação & Invocação de Ferramenta (Action)</span>
                              </div>
                              <div className="mt-0.5 font-mono text-[10px] bg-neutral-900 text-amber-300 p-1.5 rounded overflow-x-auto">
                                exec({m.cicloReact.etapa_3_acao_ferramenta?.ferramenta_executada})
                              </div>
                            </div>

                            {/* Etapa 4 */}
                            <div className="border-l-2 border-purple-600 pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                                <Eye className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                <span>4. Observação dos Dados Fatuais do Banco (Observation)</span>
                              </div>
                              <p className="mt-0.5 text-neutral-700 leading-snug">
                                {m.cicloReact.etapa_4_observacao_dados?.sintese_dados_reais}
                              </p>
                            </div>

                            {/* Etapa 5 */}
                            <div className="border-l-2 border-[#7f1d1d] pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-[#7f1d1d]">
                                <ShieldAlert className="w-3.5 h-3.5 text-[#7f1d1d] shrink-0" />
                                <span>5. Revisão Crítica & Salvaguardas Éticas (Review)</span>
                              </div>
                              <p className="mt-0.5 text-neutral-800 leading-snug">
                                {m.cicloReact.etapa_5_pensamento_revisao_critica?.analise_critica_e_ajuste}
                              </p>
                              <div className="mt-1 text-[9px] font-bold text-[#7f1d1d] uppercase tracking-wide">
                                ⚖️ {m.cicloReact.etapa_5_pensamento_revisao_critica?.status_human_in_the_loop}
                              </div>
                            </div>

                            {/* Etapa 6 */}
                            <div className="border-l-2 border-neutral-800 pl-2">
                              <div className="flex items-center gap-1.5 font-bold text-neutral-900">
                                <FileText className="w-3.5 h-3.5 text-neutral-800 shrink-0" />
                                <span>6. Parecer Final Fundamentado (Final Grounded Answer)</span>
                              </div>
                              <p className="mt-0.5 text-neutral-700 leading-snug">
                                {m.cicloReact.etapa_6_resposta_fundamentada?.resumo_conclusao}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className={`space-y-2 text-xs leading-relaxed ${m.remetente === 'usuario' ? 'text-white font-medium' : 'text-neutral-800'}`}>
                      {m.texto.split('\n\n').map((paragrafo, pIdx) => (
                        <p
                          key={pIdx}
                          dangerouslySetInnerHTML={{
                            __html: paragrafo
                              .replace(/\*\*(.*?)\*\*/g, m.remetente === 'usuario' ? '<strong class="font-bold text-white">$1</strong>' : '<strong class="font-bold text-neutral-900">$1</strong>')
                              .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
                              .replace(/\n\*\s+(.*)/g, '<br/>• $1')
                              .replace(/\n-\s+(.*)/g, '<br/>• $1')
                          }}
                        />
                      ))}
                    </div>

                    {/* INDICADORES EM BADGES */}
                    {m.indicadores && m.indicadores.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {m.indicadores.map((ind, iIdx) => (
                          <div
                            key={iIdx}
                            className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 rounded text-[10px] text-neutral-800 flex items-center gap-1 shadow-sm transition-all"
                            title={ind.descricao}
                          >
                            <span className="text-neutral-500 font-medium">{ind.rotulo}:</span>
                            <span className="font-bold text-neutral-900">{ind.valor}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* CARDS ANALÍTICOS */}
                    {m.cards && m.cards.length > 0 && (
                      <div className="space-y-2 pt-2">
                        {m.cards.map((c, cIdx) => (
                          <div
                            key={cIdx}
                            className="p-2.5 bg-neutral-50 border border-neutral-300 rounded-lg text-neutral-900 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-neutral-200 pb-1.5 mb-1.5">
                              <span className="font-bold text-[11px] text-neutral-900">{c.titulo}</span>
                              {c.badge && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-neutral-900 text-white">
                                  {c.badge}
                                </span>
                              )}
                            </div>
                            {c.destaque_valor && (
                              <div className="mb-2 p-1.5 bg-white border border-neutral-200 rounded text-center">
                                <div className="text-[9px] text-neutral-500 uppercase tracking-wide font-medium">{c.destaque_rotulo || 'Valor'}</div>
                                <div className="text-sm font-bold text-neutral-900">{c.destaque_valor}</div>
                              </div>
                            )}
                            {c.itens && c.itens.length > 0 && (
                              <div className="space-y-1 text-[10px]">
                                {c.itens.map((it, itIdx) => (
                                  <div key={itIdx} className="flex justify-between items-center text-neutral-700">
                                    <span className="text-neutral-500">{it.chave}:</span>
                                    <span className="font-semibold text-neutral-900">{it.valor}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {c.parecer && (
                              <div className="mt-2 pt-1.5 border-t border-neutral-200 text-[9px] text-neutral-600 italic">
                                {c.parecer}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div
                      className={`text-[9px] mt-1 text-right ${
                        m.remetente === 'usuario' ? 'text-rose-200' : 'text-neutral-400'
                      }`}
                    >
                      {m.hora}
                    </div>
                  </div>

                  {m.remetente === 'usuario' && (
                    <div className="w-7 h-7 rounded-full bg-neutral-300 text-neutral-800 flex items-center justify-center shrink-0 text-xs font-bold">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {enviandoChat && (
                <div className="flex gap-2.5 items-center text-xs text-neutral-500 italic">
                  <div className="w-7 h-7 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center shrink-0 text-xs font-bold">
                    IA
                  </div>
                  <span>Processando ciclo ReAct: Validando parâmetros ➔ Pensando ➔ Consultando dados ➔ Revisando...</span>
                </div>
              )}
            </div>

            {/* Sugestões de Perguntas Rápidas */}
            <div className="p-2 bg-neutral-100 border-t border-neutral-200 flex flex-wrap gap-1.5 shrink-0">
              <button
                onClick={() => handleEnviarMensagem('Quais variáveis e métricas foram usadas no modelo de IA?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                📊 Métricas & Variáveis do Modelo
              </button>
              <button
                onClick={() => handleEnviarMensagem('Como o valor venal do imóvel altera a proposta no Aureny?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                🏘️ Valor Venal no Aureny
              </button>
              <button
                onClick={() => handleEnviarMensagem('Qual região concentra o maior débito e qual a solução?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                🔥 Região Crítica (Plano Diretor)
              </button>
              <button
                onClick={() => handleEnviarMensagem('Quais são os ganhos financeiros e processuais da projeção de 5 anos?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                📈 Ganhos em 5 Anos
              </button>
              <button
                onClick={() => handleEnviarMensagem('Como o sistema identifica e corrige erros humanos nas multas?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                ⚖️ Erros Humanos em Multas
              </button>
              <button
                onClick={() => handleEnviarMensagem('Quais garantias a LGPD e o Art. 20 oferecem ao contribuinte?')}
                className="px-2 py-1 text-[11px] bg-white border border-neutral-300 rounded hover:bg-neutral-200 text-neutral-800 font-medium transition-colors"
              >
                🛡️ Conformidade LGPD & Art. 20
              </button>
            </div>

            {/* Input para Digitar ou Falar Perguntas por Voz */}
            <div className="p-3 bg-white border-t border-neutral-200 flex flex-col gap-1.5 shrink-0">
              {statusVoz && (
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded border border-rose-200 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  <span>{statusVoz}</span>
                </div>
              )}
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={inputChat}
                  onChange={(e) => setInputChat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleEnviarMensagem();
                  }}
                  placeholder={gravandoVoz ? "Fale agora no microfone..." : "Pergunte sobre as receitas, bairros de Palmas, métricas ou propostas..."}
                  className="flex-1 px-3 py-2 text-xs bg-white text-neutral-900 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 placeholder:text-neutral-500 font-medium shadow-inner"
                />

                {/* Botão de Gravação de Áudio / Voz Universal */}
                <button
                  type="button"
                  onClick={handleAlternarGravacaoVoz}
                  className={`p-2 rounded flex items-center justify-center transition-all cursor-pointer ${
                    gravandoVoz
                      ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse shadow-md ring-2 ring-rose-400'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-300'
                  }`}
                  title={gravandoVoz ? 'Parar gravação de voz' : 'Falar por voz (compatível com qualquer aparelho: celular ou PC)'}
                >
                  {gravandoVoz ? <MicOff className="w-4 h-4 text-white" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => handleEnviarMensagem()}
                  disabled={enviandoChat || !inputChat.trim()}
                  className="px-4 py-2 bg-neutral-900 text-white rounded hover:bg-neutral-800 disabled:opacity-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Enviar</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Coluna Direita: RELATÓRIO TÉCNICO DAS MÉTRICAS DO MODELO */}
          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 bg-neutral-50 border border-neutral-300 rounded-lg space-y-3">
              <div className="flex items-center gap-2 border-b border-neutral-200 pb-2">
                <BrainCircuit className="w-4 h-4 text-[#7f1d1d]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Relatório Técnico do Modelo de IA
                </h4>
              </div>

              {/* Ficha das Métricas */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b border-neutral-200 pb-1">
                  <span className="text-neutral-600">Algoritmo:</span>
                  <span className="font-mono font-bold text-neutral-900">Random Forest</span>
                </div>
                <div className="flex justify-between border-b border-neutral-200 pb-1">
                  <span className="text-neutral-600">Acurácia Global:</span>
                  <span className="font-mono font-bold text-emerald-800">100.0%</span>
                </div>
                <div className="flex justify-between border-b border-neutral-200 pb-1">
                  <span className="text-neutral-600">Recall de Inadimplência:</span>
                  <span className="font-mono font-bold text-emerald-800">100.0%</span>
                </div>
                <div className="flex justify-between border-b border-neutral-200 pb-1">
                  <span className="text-neutral-600">F1-Score:</span>
                  <span className="font-mono font-bold text-emerald-800">1.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Amostras de Validação:</span>
                  <span className="font-mono font-bold text-neutral-900">21 registros</span>
                </div>
              </div>

              {/* Lista das 8 Variáveis Utilizadas no Treinamento */}
              <div className="pt-2 border-t border-neutral-200 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider">
                  8 Variáveis Utilizadas no Treinamento:
                </span>
                <div className="space-y-1 text-[11px] font-mono text-neutral-700 bg-white p-2 rounded border border-neutral-200">
                  <div>• <code>valor_venal_imovel</code> (R$)</div>
                  <div>• <code>valor_total_debito</code> (R$)</div>
                  <div>• <code>dias_atraso</code> (Tempo)</div>
                  <div>• <code>renda_media_regiao</code> (IBGE)</div>
                  <div>• <code>razao_divida_venal_pct</code> (%)</div>
                  <div>• <code>comprometimento_renda_pct</code> (%)</div>
                  <div>• <code>tipo_pessoa</code> (PF vs PJ)</div>
                  <div>• <code>tem_processo_judicial</code> (0 ou 1)</div>
                </div>
              </div>

              {/* Como aprimorar o processo tributário */}
              <div className="pt-2 border-t border-neutral-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider">
                  Como Aprimorar o Processo Tributário:
                </span>
                <p className="text-[11px] text-neutral-600 leading-relaxed">
                  1. Ingestão contínua das notas fiscais de serviço eletrônicas (NFS-e) no PostgreSQL.<br />
                  2. Integração com a matrícula cartorária para atualização periódica do valor venal.<br />
                  3. Segmentação de cobrança: execução contenciosa para devedores de luxo e REFIS Social preventivo para bairros vulneráveis.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
