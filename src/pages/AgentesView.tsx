import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Play,
  RefreshCw,
  FileText,
  Shield,
  Layers,
  Ban,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Code,
  UploadCloud,
  FileSearch,
  CheckCheck,
  FileCheck2,
} from 'lucide-react';
import { ApiService } from '../services/api';
import type { AgenteMicrosservicoInfo } from '../types/tributario';

// Mapeamento de Rótulos Amigáveis para as Ferramentas Fiscais
const DICIONARIO_FERRAMENTAS: Record<string, { titulo: string; descricao: string; escopo: string }> = {
  tool_avaliar_quem_pode_pagar_com_fairness: {
    titulo: 'Avaliação de Capacidade Contributiva & Justiça Fiscal',
    descricao: 'Analisa capacidade de pagamento cruzando valor venal com o setor censitário do IBGE, sem expor dados pessoais.',
    escopo: 'Justiça Tributária & Anti-Viés',
  },
  tool_mapear_estrategia_por_regiao_palmas: {
    titulo: 'Mapeamento Territorial das 7 Macrorregiões Fiscais',
    descricao: 'Consolida a carteira tributária por bairros, valor venal e perfil socioeconômico em Palmas.',
    escopo: 'Inteligência Regional',
  },
  tool_auditar_anomalias_multas_erros_humanos: {
    titulo: 'Auditoria de Multas e Lançamentos com Encargos Abusivos',
    descricao: 'Detecta bitributação manual ou encargos > 25% e calcula a proposta de saneamento pelo teto legal (IPCA + 20%).',
    escopo: 'Saneamento Contábil & Defesa do Cidadão',
  },
  tool_mapear_perfis_inadimplencia_e_contorno: {
    titulo: 'Mapeamento de Perfis de Devedores & Estratégias de Saída',
    descricao: 'Classifica os 3 perfis tributários (Grandes Devedores, Comércio Médio e Vulneráveis) com soluções de contorno.',
    escopo: 'Recuperação de Crédito',
  },
  tool_gerar_parecer_executivo_auditor: {
    titulo: 'Emissão de Parecer Executivo para o Auditor Fiscal',
    descricao: 'Gera tópicos de reflexão fundamentados e auditados para apoiar a homologação humana da autoridade fiscal.',
    escopo: 'Human-in-the-Loop (Art. 20 LGPD)',
  },
  tool_auditar_vies_geografico_carteira: {
    titulo: 'Auditoria de Viés Geográfico da Carteira de Cobrança',
    descricao: 'Verifica se ações judiciais estão concentradas indevidamente em bairros de baixa renda.',
    escopo: 'Equidade & Conformidade Legal',
  },
  tool_projetar_progressao_futura_solucoes: {
    titulo: 'Projeção Quinquenal de Arrecadação e Redução de Custas',
    descricao: 'Calcula o impacto anual (2026-2030) na liquidez municipal e economia processual gerada pela IA.',
    escopo: 'Planejamento Fazendário Plurianual',
  },
  tool_responder_chat_assistente_fiscal: {
    titulo: 'Assistente Autônomo Fiscal (Ciclo ReAct em 6 Etapas)',
    descricao: 'Processamento de perguntas em linguagem natural cruzando base PostgreSQL e IBGE.',
    escopo: 'Copilot Fazendário',
  },
  tool_mascarar_pii: {
    titulo: 'Anonimização e Minimização de Dados Pessoais (LGPD)',
    descricao: 'Aplica hash irreversível e máscaras em CPFs/CNPJs garantindo Blind Inference.',
    escopo: 'Privacidade & Blind Inference',
  },
  tool_verificar_consentimento_ou_base_legal: {
    titulo: 'Verificação de Base Legal de Tratamento Tributário',
    descricao: 'Audita conformidade com Art. 7º, II e Art. 23 da LGPD para execução de políticas públicas.',
    escopo: 'Governança Jurídica',
  },
};

export const AgentesView: React.FC = () => {
  const [agentes, setAgentes] = useState<AgenteMicrosservicoInfo[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [agenteSelecionado, setAgenteSelecionado] = useState<AgenteMicrosservicoInfo | null>(null);
  const [ferramentaSelecionada, setFerramentaSelecionada] = useState<string>('');
  const [executando, setExecutando] = useState(false);
  const [resultado, setResultado] = useState<any>(null);
  const [mostrarJsonTecnico, setMostrarJsonTecnico] = useState(false);

  // Aba ativa na visão: Procedimentos dos Agentes vs. Leitor de PDF Fiscal
  const [abaVisao, setAbaVisao] = useState<'procedimentos' | 'leitor_pdf'>('procedimentos');
  const [analisandoPdf, setAnalisandoPdf] = useState(false);
  const [resultadoPdf, setResultadoPdf] = useState<any>(null);
  const [nomeArquivoPdf, setNomeArquivoPdf] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNomeArquivoPdf(file.name);
    setAnalisandoPdf(true);
    setResultadoPdf(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const resp = await ApiService.analisarDocumentoPdf(base64, file.name);
          setResultadoPdf(resp);
        } catch (err: any) {
          setResultadoPdf({
            sucesso: false,
            erro: err?.message || 'Falha na análise do PDF.',
          });
        } finally {
          setAnalisandoPdf(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setAnalisandoPdf(false);
    }
  };

  const handleSimularExemploPdf = async (tipo: 'iptu' | 'cda') => {
    setAnalisandoPdf(true);
    setResultadoPdf(null);
    setNomeArquivoPdf(
      tipo === 'iptu' ? 'Notificacao_Lancamento_IPTU_2025_Palmas.pdf' : 'Certidao_Divida_Ativa_CDA_04921_SEFIN.pdf'
    );

    const textoExemplo =
      tipo === 'iptu'
        ? `PREFEITURA MUNICIPAL DE PALMAS - SECRETARIA MUNICIPAL DE FINANÇAS
NOTIFICAÇÃO DE LANÇAMENTO DO IMPOSTO PREDIAL E TERRITORIAL URBANO - IPTU
Exercício Fiscal: 2025 | Inscrição Imobiliária (CCI): 01.04.08.012-001
Contribuinte: JOAO SILVA PEREIRA (CPF Mascarado: ***.842.119-**)
Endereço: Quadra ARSE 14 (104 Sul), Alameda 04, Lote 12 - Palmas/TO
Valor Venal do Terreno: R$ 180.000,00 | Valor Venal da Construção: R$ 145.000,00 | Valor Venal Total: R$ 325.000,00
IPTU Lançado: R$ 1.850,00 | Taxa de Coleta de Lixo: R$ 180,00
Vencimento Cota Única (com 10% de desconto): 15/03/2025. Parcela em aberto com encargos de 2024 acumulados.`
        : `ESTADO DO TOCANTINS - MUNICÍPIO DE PALMAS - PROCURADORIA FISCAL
CERTIDÃO DE DÍVIDA ATIVA (CDA) Nº 04921/2024
Processo Administrativo Fiscal: 2024/SEFIN/008412
Devedor Principal: CARLOS EDUARDO DE OLIVEIRA (CPF Mascarado: ***.319.450-**)
Inscrição Imobiliária: 02.08.12.004 - Bairro: Taquaralto (Região Sul)
Natureza do Crédito: IPTU e Taxas Municipais (Exercícios 2021, 2022, 2023)
Valor Principal Inscrito: R$ 3.820,00 | Multa Moratória: R$ 764,00 | Juros Moratórios: R$ 980,00
Total Consolidado da Dívida: R$ 5.564,00
Fundamento Legal: Lei Complementar Municipal 285/2013 (Código Tributário Municipal) e Art. 2º da Lei Federal 6.830/80.`;

    try {
      const resp = await ApiService.analisarDocumentoPdf('', nomeArquivoPdf, textoExemplo);
      setResultadoPdf(resp);
    } catch (err: any) {
      setResultadoPdf({
        sucesso: false,
        erro: err?.message || 'Falha ao processar simulação.',
      });
    } finally {
      setAnalisandoPdf(false);
    }
  };

  const carregarAgentes = async () => {
    setCarregando(true);
    try {
      const resp = await ApiService.obterCatalogoAgentes();
      setAgentes(resp.agentes || []);
      if (resp.agentes && resp.agentes.length > 0) {
        setAgenteSelecionado(resp.agentes[0]);
        if (resp.agentes[0].ferramentas_permitidas && resp.agentes[0].ferramentas_permitidas.length > 0) {
          setFerramentaSelecionada(resp.agentes[0].ferramentas_permitidas[0]);
        }
      }
    } catch (err) {
      console.error('Falha ao carregar catálogo de agentes:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarAgentes();
  }, []);

  const handleSelecionarAgente = (agente: AgenteMicrosservicoInfo) => {
    setAgenteSelecionado(agente);
    setResultado(null);
    if (agente.ferramentas_permitidas && agente.ferramentas_permitidas.length > 0) {
      setFerramentaSelecionada(agente.ferramentas_permitidas[0]);
    } else {
      setFerramentaSelecionada('');
    }
  };

  const handleSelecionarFerramenta = (nome: string) => {
    setFerramentaSelecionada(nome);
    setResultado(null);
  };

  const handleExecutar = async () => {
    if (!agenteSelecionado || !ferramentaSelecionada) return;
    setExecutando(true);
    setResultado(null);

    try {
      const resp = await ApiService.executarFerramentaAgente(
        agenteSelecionado.id_agente,
        ferramentaSelecionada,
        { origem: 'painel_auditor_sitrib', simulacao: false }
      );
      setResultado(resp);
    } catch (err: any) {
      setResultado({
        status: 'erro',
        mensagem: err?.message || 'Falha ao executar procedimento do agente.',
      });
    } finally {
      setExecutando(false);
    }
  };

  const obterInfoFerramenta = (nome: string) => {
    return (
      DICIONARIO_FERRAMENTAS[nome] || {
        titulo: nome.replace(/_/g, ' ').replace(/^tool /, 'Procedimento: '),
        descricao: 'Procedimento técnico homologado para auditoria e inteligência fiscal.',
        escopo: 'Auditoria Municipal',
      }
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Cabeçalho Executivo */}
      <div className="border-b-2 border-neutral-900 pb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-neutral-900" />
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-800">
              SITRIB Palmas • Apoio à Tomada de Decisão
            </span>
          </div>
          <h1 className="text-2xl font-bold text-neutral-900">Assistentes Fiscais de Inteligência Artificial</h1>
          <p className="text-sm text-neutral-600">
            Serviços especializados para auxílio ao Auditor e Gestor. Todas as decisões requerem homologação humana obrigatória (Art. 20 LGPD & Art. 142 CTN).
          </p>
        </div>

        <button
          onClick={carregarAgentes}
          disabled={carregando}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-neutral-900 text-white rounded hover:bg-neutral-800 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
          <span>{carregando ? 'Sincronizando...' : 'Atualizar Catálogo'}</span>
        </button>
      </div>

      {/* Navegador de Modo: Procedimentos dos 4 Agentes vs. Leitor de PDF Fiscal */}
      <div className="flex items-center gap-2 border-b border-neutral-200">
        <button
          onClick={() => setAbaVisao('procedimentos')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-xs font-bold transition-all cursor-pointer ${
            abaVisao === 'procedimentos'
              ? 'bg-neutral-900 text-white shadow'
              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Procedimentos dos 4 Agentes Especialistas</span>
        </button>

        <button
          onClick={() => setAbaVisao('leitor_pdf')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-xs font-bold transition-all cursor-pointer ${
            abaVisao === 'leitor_pdf'
              ? 'bg-[#7f1d1d] text-white shadow'
              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
          }`}
        >
          <FileSearch className="w-4 h-4" />
          <span>Auditoria de Documentos & Leitor de PDF (IA)</span>
          <span className="px-1.5 py-0.5 text-[9px] bg-amber-400 text-neutral-900 rounded font-bold uppercase">
            Novo
          </span>
        </button>
      </div>

      {/* Visão 1: Catálogo e Procedimentos dos 4 Agentes */}
      {abaVisao === 'procedimentos' && (
        <div className="space-y-6">
          {/* Grade de Seleção dos Agentes Especializados */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {agentes.map((ag) => {
          const selecionado = agenteSelecionado?.id_agente === ag.id_agente;
          return (
            <button
              key={ag.id_agente}
              onClick={() => handleSelecionarAgente(ag)}
              className={`p-4 text-left border rounded-lg transition-all flex flex-col justify-between cursor-pointer ${
                selecionado
                  ? 'border-neutral-900 bg-neutral-900 text-white shadow-md'
                  : 'border-neutral-200 bg-white hover:border-neutral-400 text-neutral-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Bot className={`w-4 h-4 ${selecionado ? 'text-amber-400' : 'text-neutral-700'}`} />
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                    selecionado ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-700'
                  }`}>
                    Ativo
                  </span>
                </div>
                <div className="font-bold text-xs leading-snug">{ag.nome}</div>
                <div className={`text-[11px] mt-1.5 line-clamp-2 ${selecionado ? 'text-neutral-300' : 'text-neutral-500'}`}>
                  {ag.escopo_estrito}
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-neutral-700/40 text-[11px] flex items-center justify-between">
                <span className={selecionado ? 'text-neutral-400' : 'text-neutral-500'}>
                  {ag.ferramentas_permitidas?.length || 0} procedimentos
                </span>
                <span className="font-semibold text-xs">{selecionado ? 'Selecionado' : 'Abrir'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Painel Operacional do Agente Selecionado */}
      {agenteSelecionado && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Coluna da Esquerda: Lista de Procedimentos Autorizados */}
          <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-lg p-5 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-neutral-900">
                <Layers className="w-4 h-4 text-neutral-700" />
                <span>Procedimentos de {agenteSelecionado.nome}</span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                Selecione um procedimento para disparar a consulta e auditoria analítica:
              </p>
            </div>

            <div className="space-y-2">
              {(agenteSelecionado.ferramentas_permitidas || []).map((nomeFerramenta) => {
                const ativa = ferramentaSelecionada === nomeFerramenta;
                const info = obterInfoFerramenta(nomeFerramenta);
                return (
                  <button
                    key={nomeFerramenta}
                    onClick={() => handleSelecionarFerramenta(nomeFerramenta)}
                    className={`w-full text-left p-3 rounded-md border text-xs transition-all cursor-pointer ${
                      ativa
                        ? 'border-[#7f1d1d] bg-neutral-50 ring-1 ring-[#7f1d1d] text-neutral-900'
                        : 'border-neutral-200 hover:bg-neutral-50 text-neutral-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{info.titulo}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-neutral-100 rounded text-neutral-600 font-medium">
                        {info.escopo}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                      {info.descricao}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Proibições & Travas de Segurança */}
            {agenteSelecionado.proibicoes && agenteSelecionado.proibicoes.length > 0 && (
              <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-md text-xs space-y-1.5">
                <div className="font-bold text-neutral-900 flex items-center gap-1.5 text-xs">
                  <Ban className="w-3.5 h-3.5 text-[#7f1d1d]" />
                  <span>Salvaguardas Éticas & Proibições Legais:</span>
                </div>
                <ul className="list-disc pl-4 text-[11px] text-neutral-600 space-y-1">
                  {agenteSelecionado.proibicoes.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between border-t border-neutral-200">
              <div className="text-[11px] text-neutral-500 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Governança LGPD Ativa</span>
              </div>
              <button
                onClick={handleExecutar}
                disabled={executando || !ferramentaSelecionada}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#7f1d1d] hover:bg-[#601515] text-white rounded-md transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{executando ? 'Executando Procedimento...' : 'Executar Análise'}</span>
              </button>
            </div>
          </div>

          {/* Coluna da Direita: Relatório Executivo Estruturado */}
          <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-lg p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-neutral-800" />
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                    Resultado da Análise & Parecer Técnico
                  </span>
                </div>
                {resultado && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Concluído
                  </span>
                )}
              </div>

              <div className="mt-4">
                {executando ? (
                  <div className="py-20 text-center space-y-2">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-neutral-700" />
                    <p className="text-xs text-neutral-600">Consultando PostgreSQL e aplicando modelos de inteligência fiscal...</p>
                  </div>
                ) : resultado ? (
                  <div className="space-y-4">
                    {/* Header do Parecer do Agente */}
                    <div className="p-3 bg-neutral-100 border border-neutral-200 rounded-lg flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-[#7f1d1d]" />
                        <span className="text-xs font-bold text-neutral-900">
                          {resultado.agente || agenteSelecionado.nome}
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 bg-neutral-200 text-neutral-700 font-mono rounded">
                        {resultado.ferramenta_executada || ferramentaSelecionada}
                      </span>
                    </div>

                    {/* 1. Parecer de Verificação e Autorização LGPD / Sigilo Fiscal */}
                    {resultado.parecer_lgpd && (
                      <div
                        className={`p-4 rounded-lg border space-y-2 ${
                          resultado.autorizado !== false
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'bg-rose-50 border-rose-300 text-rose-950'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <Shield className="w-4 h-4 text-emerald-700" />
                            <span>Parecer de Segurança Jurídica & LGPD:</span>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              resultado.autorizado !== false
                                ? 'bg-emerald-200 text-emerald-900'
                                : 'bg-rose-200 text-rose-900'
                            }`}
                          >
                            {resultado.autorizado !== false ? 'AUTORIZADO' : 'BLOQUEADO'}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed font-medium">
                          {resultado.parecer_lgpd}
                        </p>
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-emerald-200 text-[11px]">
                          <div>
                            Perfil Operador: <strong className="uppercase">{resultado.perfil_operador || 'Auditor'}</strong>
                          </div>
                          <div>
                            Finalidade: <strong className="font-mono">{resultado.finalidade_declarada || 'AUDITORIA_FISCAL_SEFIN'}</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. Diagnóstico de Governança e Regras LGPD Ativas */}
                    {resultado.status_conformidade && (
                      <div className="p-4 bg-sky-50 border border-sky-300 rounded-lg space-y-2.5 text-sky-950">
                        <div className="flex items-center gap-2 font-bold text-xs text-sky-900">
                          <CheckCircle2 className="w-4 h-4 text-sky-700" />
                          <span>Status de Conformidade: {resultado.status_conformidade}</span>
                        </div>
                        {resultado.regras_ativas && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-900">
                              Salvaguardas e Regras de Governança Ativas:
                            </span>
                            <ul className="list-disc pl-4 text-xs space-y-1 text-sky-900">
                              {resultado.regras_ativas.map((r: string, idx: number) => (
                                <li key={idx}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {resultado.exemplo_mascaramento && (
                          <div className="pt-2 border-t border-sky-200 text-[11px] font-mono bg-sky-100/60 p-2 rounded">
                            Mascara Ativa: {JSON.stringify(resultado.exemplo_mascaramento)}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. Mascaramento PII em Execução Direta */}
                    {resultado.mascara_aplicada && (
                      <div className="p-4 bg-neutral-50 border border-neutral-300 rounded-lg space-y-2">
                        <div className="flex items-center gap-2 font-bold text-xs text-neutral-900">
                          <Shield className="w-4 h-4 text-neutral-700" />
                          <span>Dados Mascarados com Sucesso (Blind Inference LGPD Art. 46):</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-white p-3 border rounded">
                          <div>CPF/CNPJ: <strong>{resultado.cpf_cnpj_tratado || '***.***.***-**'}</strong></div>
                          <div>Nome: <strong>{resultado.nome_tratado || 'Anonimizado'}</strong></div>
                          <div>E-mail: <strong>{resultado.email_tratado || '***@***'}</strong></div>
                          <div>Telefone: <strong>{resultado.telefone_tratado || '****-****'}</strong></div>
                        </div>
                      </div>
                    )}

                    {/* 4. Diagnóstico de Carteira IPTU vs ISSQN */}
                    {resultado.analise_por_tributo && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                          Diagnóstico da Carteira da Dívida Ativa por Tributo:
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {resultado.analise_por_tributo.map((item: any, idx: number) => (
                            <div key={idx} className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-lg space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-[#7f1d1d]">{item.tributo}</span>
                                <span className="text-[10px] bg-neutral-200 px-2 py-0.5 rounded font-semibold">
                                  {item.quantidade_titulos} títulos
                                </span>
                              </div>
                              <p className="text-[11px] text-neutral-600 line-clamp-2">{item.natureza_juridica}</p>
                              <div className="pt-2 border-t border-neutral-200 text-xs flex justify-between">
                                <span className="text-neutral-500">Valor Atualizado:</span>
                                <strong className="font-mono text-neutral-900">
                                  {(item.valor_atualizado_soma || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </strong>
                              </div>
                              <div className="text-[11px] text-neutral-500 flex justify-between">
                                <span>Títulos Ajuizados:</span>
                                <strong>{item.titulos_ajuizados}</strong>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 5. Topo da Fila de Prioridades Max-Heap */}
                    {resultado.topo_fila_max_heap && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                            Contribuintes Priorizados na Árvore Max-Heap:
                          </h4>
                          <span className="text-[11px] font-semibold text-neutral-600">
                            {resultado.total_contribuintes_no_filtro} devedores no filtro
                          </span>
                        </div>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {resultado.topo_fila_max_heap.map((h: any, idx: number) => (
                            <div key={idx} className="p-3 bg-neutral-50 border border-neutral-200 rounded text-xs flex items-center justify-between">
                              <div>
                                <span className="font-bold text-neutral-900">#{idx + 1} - Score: {h.score_recuperacao || h.score}</span>
                                <div className="text-[11px] text-neutral-500 font-mono mt-0.5">
                                  CPF/CNPJ: {h.cpf_cnpj || h.contribuinte_cpf} • {h.bairro || 'Palmas'}
                                </div>
                              </div>
                              <strong className="text-xs font-mono text-[#7f1d1d]">
                                {(h.valor_total || h.valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 6. Diagnóstico da Armadilha 5.4 de Dupla Contagem Contábil */}
                    {resultado.fator_dupla_contagem && (
                      <div className="p-4 bg-amber-50 border border-amber-300 rounded-lg space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <AlertTriangle className="w-4 h-4 text-amber-700" />
                          <span>Auditoria da Armadilha Contábil 5.4 (Dupla Contagem nas Receitas):</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="p-2.5 bg-white border border-amber-200 rounded">
                            <span className="text-[10px] font-bold text-neutral-500 uppercase">Soma Ingênua (Todos os Níveis)</span>
                            <div className="text-sm font-bold font-mono text-rose-700 mt-1">
                              {(resultado.soma_ingenua_todos_niveis || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                          </div>
                          <div className="p-2.5 bg-white border border-amber-200 rounded">
                            <span className="text-[10px] font-bold text-neutral-500 uppercase">Soma Real (Raiz Contábil)</span>
                            <div className="text-sm font-bold font-mono text-emerald-700 mt-1">
                              {(resultado.soma_correta_apenas_raiz || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                          </div>
                          <div className="p-2.5 bg-white border border-amber-200 rounded">
                            <span className="text-[10px] font-bold text-neutral-500 uppercase">Fator de Distorção</span>
                            <div className="text-sm font-bold font-mono text-amber-800 mt-1">
                              {resultado.fator_dupla_contagem}
                            </div>
                          </div>
                        </div>
                        {resultado.recomendacao_auditoria && (
                          <p className="text-xs text-amber-900 bg-amber-100/70 p-2.5 rounded leading-relaxed border border-amber-200">
                            <strong>Orientação da SEFIN:</strong> {resultado.recomendacao_auditoria}
                          </p>
                        )}
                      </div>
                    )}

                    {/* 7. Auditoria de Viés Geográfico e Capacidade */}
                    {resultado.resumo_capacidade_carteira && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                          Resumo da Auditoria de Capacidade & Fairness:
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {Object.entries(resultado.resumo_capacidade_carteira).map(([key, val]: [string, any]) => (
                            <div key={key} className="p-2.5 bg-neutral-50 border border-neutral-200 rounded text-center">
                              <span className="text-[10px] font-bold text-neutral-500 uppercase block truncate">
                                {key.replace(/_/g, ' ')}
                              </span>
                              <span className="text-base font-bold font-mono text-neutral-900">{val}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Caso com KPIs / Resumo */}
                    {resultado.kpis_sintese && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="p-3 bg-neutral-50 border border-neutral-200 rounded">
                          <span className="text-[10px] font-bold uppercase text-neutral-500">Estoque Total</span>
                          <div className="text-sm font-bold font-mono text-neutral-900 mt-0.5">
                            {(resultado.kpis_sintese.estoque_total_divida_ativa || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </div>
                        </div>
                        <div className="p-3 bg-neutral-50 border border-neutral-200 rounded">
                          <span className="text-[10px] font-bold uppercase text-neutral-500">Juros Negociáveis</span>
                          <div className="text-sm font-bold font-mono text-[#7f1d1d] mt-0.5">
                            {(resultado.kpis_sintese.total_juros_multa_negociaveis || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </div>
                        </div>
                        <div className="p-3 bg-neutral-50 border border-neutral-200 rounded">
                          <span className="text-[10px] font-bold uppercase text-neutral-500">Região Prioritária</span>
                          <div className="text-xs font-bold text-neutral-900 mt-1 truncate">
                            {resultado.kpis_sintese.regiao_maior_estoque || 'Plano Diretor Sul'}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Caso de Auditoria de Anomalias de Multas */}
                    {resultado.anomalias_multas_detectadas !== undefined && (
                      <div className="p-4 bg-amber-50 border border-amber-300 rounded space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <AlertTriangle className="w-4 h-4 text-amber-700" />
                          <span>Auditoria de Lançamentos Manuais & Encargos Desproporcionais</span>
                        </div>
                        <p className="text-xs text-amber-800 leading-relaxed">
                          Foram auditados <strong>{resultado.total_lancamentos_auditados}</strong> lançamentos e detectadas <strong>{resultado.anomalias_multas_detectadas}</strong> anomalias com juros e multas acima do teto legal. Excesso passível de saneamento: <strong>{(resultado.excesso_total_passivel_saneamento_reais || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong>.
                        </p>
                      </div>
                    )}

                    {/* Tópicos de Reflexão do Auditor */}
                    {resultado.topicos_para_pensar_ia && (
                      <div className="space-y-2.5">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                          Pontos Fundamentados para Homologação do Auditor Fiscal:
                        </h4>
                        <div className="space-y-2">
                          {resultado.topicos_para_pensar_ia.map((t: any, i: number) => (
                            <div key={i} className="p-3 bg-neutral-50 border-l-4 border-l-[#7f1d1d] rounded text-xs space-y-1">
                              <div className="font-bold text-neutral-900">{t.titulo}</div>
                              <p className="text-neutral-700 leading-relaxed">{t.analise_ia}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Projeções Quinquenais */}
                    {resultado.resumo_executivo && (
                      <div className="p-4 bg-emerald-50 border border-emerald-300 rounded space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                          <TrendingUp className="w-4 h-4 text-emerald-700" />
                          <span>Projeção Quinquenal Oficial (2026-2030)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-emerald-900">
                          <div>Ganho Líquido Incremental: <strong>+{(resultado.resumo_executivo.ganho_arrecadacao_incremental_reais || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></div>
                          <div>Queda do Estoque: <strong>-{(resultado.resumo_executivo.reducao_divida_ativa_pct || 73.6)}%</strong></div>
                        </div>
                      </div>
                    )}

                    {/* Texto Geral ou Parecer */}
                    {resultado.resposta && (
                      <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded text-xs leading-relaxed whitespace-pre-wrap">
                        {resultado.resposta}
                      </div>
                    )}

                    {/* Alternador de Visualização Técnica */}
                    <div className="pt-2 border-t border-neutral-200">
                      <button
                        onClick={() => setMostrarJsonTecnico(!mostrarJsonTecnico)}
                        className="text-[11px] text-neutral-500 hover:text-neutral-900 flex items-center gap-1 cursor-pointer"
                      >
                        <Code className="w-3.5 h-3.5" />
                        <span>{mostrarJsonTecnico ? 'Ocultar Detalhes Técnicos (JSON)' : 'Inspecionar Detalhes Técnicos da Resposta'}</span>
                      </button>
                      {mostrarJsonTecnico && (
                        <pre className="mt-2 p-3 bg-neutral-900 text-neutral-100 rounded text-[11px] font-mono overflow-x-auto max-h-[220px]">
                          {JSON.stringify(resultado, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="py-20 text-center space-y-2">
                    <Bot className="w-8 h-8 mx-auto text-neutral-400" />
                    <p className="text-xs text-neutral-500">
                      Selecione um procedimento na lista à esquerda e clique em <strong>&quot;Executar Análise&quot;</strong> para consultar os dados oficiais.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-neutral-100 text-[11px] text-neutral-500 flex items-center justify-between">
              <span>Isolamento estrito: Agentes de IA são consultivos (Art. 142 CTN).</span>
              <span className="font-mono text-[10px]">WCAG AAA</span>
            </div>
          </div>
        </div>
      )}
        </div>
      )}

      {/* Visão 2: Leitor & Auditor de Documentos PDF com Inteligência Artificial */}
      {abaVisao === 'leitor_pdf' && (
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 rounded-lg p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-200 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <FileSearch className="w-4 h-4 text-[#7f1d1d]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                    Auditoria Documental Multimodal • OCR & IA Generativa
                  </span>
                </div>
                <h2 className="text-lg font-bold text-neutral-900">
                  Leitor de Carnês de IPTU, Certidões de Dívida Ativa (CDA) e DAMs
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Faça upload de qualquer documento fiscal em PDF para extração automática de dados cadastrais, auditoria de encargos e emissão do Aval Técnico fundamentado.
                </p>
              </div>

              {/* Botões Rápidos de Simulação para Teste Instantâneo */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-neutral-500">Testar com exemplos:</span>
                <button
                  onClick={() => handleSimularExemploPdf('iptu')}
                  disabled={analisandoPdf}
                  className="px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded border border-neutral-300 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Notificação IPTU 2025
                </button>
                <button
                  onClick={() => handleSimularExemploPdf('cda')}
                  disabled={analisandoPdf}
                  className="px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded border border-neutral-300 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  Certidão CDA Dívida Ativa
                </button>
              </div>
            </div>

            {/* Área de Upload / Arrastar Arquivo */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-neutral-300 hover:border-[#7f1d1d] bg-neutral-50/70 hover:bg-neutral-50 rounded-xl p-8 text-center cursor-pointer transition-all space-y-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleUploadPdf}
              />
              <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-[#7f1d1d]">
                <UploadCloud className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-neutral-900">
                  Clique para selecionar ou arraste o documento PDF aqui
                </p>
                <p className="text-xs text-neutral-500 mt-1">
                  Suporta Carnê de IPTU, Certidão de Dívida Ativa (CDA), Requerimentos e DAMs de Palmas (até 15MB)
                </p>
              </div>
              {nomeArquivoPdf && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-neutral-300 rounded-full text-xs font-medium text-neutral-800">
                  <FileText className="w-3.5 h-3.5 text-[#7f1d1d]" />
                  <span>Arquivo: {nomeArquivoPdf}</span>
                </div>
              )}
            </div>

            {/* Estado de Carregamento */}
            {analisandoPdf && (
              <div className="py-12 text-center space-y-3 bg-neutral-50 rounded-lg border border-neutral-200">
                <RefreshCw className="w-7 h-7 animate-spin mx-auto text-[#7f1d1d]" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-neutral-900">Processando documento fiscal com a IA...</p>
                  <p className="text-xs text-neutral-500">
                    Extraindo Inscrição Imobiliária (CCI), aplicando máscara LGPD e auditando conformidade com a LC 285/2013 de Palmas.
                  </p>
                </div>
              </div>
            )}

            {/* Resultado da Auditoria Documental */}
            {resultadoPdf && !analisandoPdf && (
              <div className="space-y-5 pt-2">
                <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="w-5 h-5 text-emerald-600" />
                    <span className="font-bold text-sm text-neutral-900">
                      Resultado da Auditoria Documental da IA
                    </span>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-semibold flex items-center gap-1">
                    <CheckCheck className="w-3.5 h-3.5" /> Documento Auditado
                  </span>
                </div>

                {/* Grid com Dados Cadastrais Extraídos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-neutral-500 block">Tipo do Documento</span>
                    <strong className="text-xs text-neutral-900 mt-1 block">
                      {resultadoPdf.tipo_documento || 'Documento Tributário'}
                    </strong>
                  </div>

                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-neutral-500 block">Inscrição CCI / Imóvel</span>
                    <strong className="text-xs font-mono text-neutral-900 mt-1 block">
                      {resultadoPdf.inscricao_imobiliaria_cci || 'Não identificado'}
                    </strong>
                  </div>

                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-neutral-500 block">Contribuinte (LGPD)</span>
                    <strong className="text-xs text-neutral-900 mt-1 block truncate">
                      {resultadoPdf.contribuinte_mascarado || 'Contribuinte Anonimizado'}
                    </strong>
                    <span className="text-[10px] text-neutral-500 font-mono block">
                      {resultadoPdf.cpf_cnpj_mascarado || '***.***.***-**'}
                    </span>
                  </div>

                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
                    <span className="text-[10px] font-bold uppercase text-neutral-500 block">Tributo & Exercício</span>
                    <strong className="text-xs text-neutral-900 mt-1 block">
                      {resultadoPdf.tributo || 'IPTU'} ({resultadoPdf.exercicio || '2025'})
                    </strong>
                  </div>
                </div>

                {/* Valores Auditados */}
                {resultadoPdf.valores && (
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 block">
                      Composição Financeira Auditada:
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-white p-2.5 rounded border border-neutral-200">
                        <span className="text-[10px] text-neutral-500 uppercase block">Principal</span>
                        <strong className="font-mono text-neutral-900 text-sm">
                          {(resultadoPdf.valores.principal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </strong>
                      </div>
                      <div className="bg-white p-2.5 rounded border border-neutral-200">
                        <span className="text-[10px] text-neutral-500 uppercase block">Multa</span>
                        <strong className="font-mono text-neutral-700 text-sm">
                          {(resultadoPdf.valores.multa || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </strong>
                      </div>
                      <div className="bg-white p-2.5 rounded border border-neutral-200">
                        <span className="text-[10px] text-neutral-500 uppercase block">Juros Moratórios</span>
                        <strong className="font-mono text-neutral-700 text-sm">
                          {(resultadoPdf.valores.juros || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </strong>
                      </div>
                      <div className="bg-white p-2.5 rounded border border-neutral-200">
                        <span className="text-[10px] text-neutral-500 uppercase block">Total Consolidado</span>
                        <strong className="font-mono text-[#7f1d1d] text-sm">
                          {(resultadoPdf.valores.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Irregularidades Detectadas */}
                {resultadoPdf.irregularidades_ou_anomalias && resultadoPdf.irregularidades_ou_anomalias.length > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-300 rounded-lg space-y-2 text-xs text-amber-950">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-700" />
                      <span>Pontos de Atenção & Auditoria Fiscal:</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1">
                      {resultadoPdf.irregularidades_ou_anomalias.map((item: string, idx: number) => (
                        <li key={idx} className="leading-relaxed">{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Aval Técnico do Auditor Fiscal (IA) */}
                {resultadoPdf.aval_tecnico_auditor && (
                  <div className="p-4 bg-white border-l-4 border-l-[#7f1d1d] border border-neutral-200 rounded-r-lg space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-[#7f1d1d]" />
                        <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                          Aval Técnico Fundamentado da IA (SEFIN Palmas)
                        </span>
                      </div>
                      {resultadoPdf.acao_recomendada && (
                        <span className="px-2.5 py-0.5 text-[10px] font-bold bg-[#7f1d1d] text-white rounded uppercase">
                          {resultadoPdf.acao_recomendada.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-800 leading-relaxed font-serif">
                      {resultadoPdf.aval_tecnico_auditor}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentesView;
