# SITRIB — Frontend (Sistema Integrado de Inteligencia Tributaria)

Interface web institucional, acessivel e analitica desenvolvida para a Prefeitura Municipal de Palmas e Secretaria de Financas (SEFIN), como parte do Projeto Integrador do curso de Inteligencia Artificial da Universidade Federal do Tocantins (UFT).

---

## Identificacao e Integracao

* **Equipe de Desenvolvimento:** Adriel Morais (Product Owner), Gabriel Lopes (Scrum Master), Joao Pedro Figueredo (Desenvolvedor), Rayssa de Oliveira Santos (Desenvolvedora), Samuel Jaco (Convidado).
* **Coordenacao Academica:** Prof. Dr. David Nadler Prata.
* **Repositorio do Backend:** https://github.com/gabriellopes25-ribeiro/projetointegradorUFT
* **Repositorio Oficial do Frontend:** https://github.com/AadrielL/sitrib-frontend

---

## Visao Arquitetural e Tecnologias

A aplicacao cliente adota uma arquitetura modular orientada a componentes desacoplados, integrando visualizacoes geoespaciais, controle estrito de acessibilidade e interacao com inteligencias artificiais generativas e preditivas.

* **Biblioteca Base:** React 19 com TypeScript em tipagem estrita (`verbatimModuleSyntax`).
* **Compilador e Empacotador:** Vite 8 com Hot Module Replacement otimizado.
* **Sistema de Estilos:** Tailwind CSS v4 com paleta governamental formal (Vinho #7f1d1d, Cinza Escuro #111827 e Branco Puro).
* **Camada Geoespacial:** Leaflet e React-Leaflet integrados a tiles do OpenStreetMap para renderizacao vetorial das 7 macrorregioes de Palmas.
* **Iconografia:** Lucide React para icones de sinalizacao tecnica e institucional.
* **Acessibilidade Universal:** Em conformidade com os padroes internacionais WCAG AAA.

---

## Modulos Funcionais do Sistema

### 1. Painel Geral de Arrecadacao (Dashboard)
Apresenta visao executiva dos indicadores macrofiscais de Palmas:
* Total da receita municipal saneada (R$ 1,81 bilhao apos expurgo da Armadilha Contabil 5.4).
* Estoque consolidado da divida ativa cadastrada no piloto (R$ 1.084.481,25).
* Discriminacao da arrecadacao por tributo (IPTU, ISSQN e Taxas de Coleta/Alvaras).
* Metricas censitarias do IBGE (populacao oficial de 313.349 habitantes e renda media domiciliar de R$ 3.250,50).

### 2. Mapa Territorial e Macrozonas Censitarias
Analise georreferenciada das 7 macrorregioes de Palmas (Plano Diretor Norte, Plano Diretor Sul, Regiao Sul / Aureny, Taquaralto, Taquari, Regiao Norte e Zona Rural / Distritos):
* Mapa interativo com camadas de calor indicando inadimplencia, liquidez e vulnerabilidade social.
* Grade analitica de cards de imoveis com calculo automatizado da Razao Divida / Patrimonio.
* Graficos de projecao de arrecadacao comparando o cenario inercial com o cenario otimizado por inteligencia artificial.

### 3. Fila de Cobranca Prioritaria
Visualizacao da ordenacao algoritmica da divida ativa municipal:
* Exibicao em tempo real do processamento realizado pelo Max-Heap binario O(log n).
* Destaque para grandes devedores com alta solvencia patrimonial e exclusao mandatoria de familias em situacao de vulnerabilidade inscritas no IPTU Social.

### 4. Dossiê Fiscal Unificado e Protecao LGPD
Consulta estruturada por CPF, CNPJ ou Inscricao Imobiliaria (CCI):
* Exibicao de dados cadastrais do imovel, certidoes de divida ativa (CDA) e historico de execucoes fiscais.
* Mascaramento automatico de dados pessoais (Blind Inference) para perfis sem credencial de auditoria fiscal.

### 5. Revisao de Multas e Desjudicializacao
Modulo de defesa previa e saneamento de lancamentos:
* Deteccao automatica de encargos moratorios que excedem 100% do tributo original ou decorrentes de erro de digitacao.
* Calculo do valor saneado para viabilizar conciliacao amigavel conforme o Art. 142 do Codigo Tributario Nacional.

### 6. Transparencia de Receitas Municipais
Apresentacao dos 182.808 registros contabeis coletados do Portal Novo da Prefeitura de Palmas, permitindo a fiscalizacao publica e o controle social da receita municipal.

### 7. Simulador de Reajuste Tributario
Ambiente de simulacao parametrica para analise de impacto financeiro em alteracoes de aliquotas e indices inflacionarios sem contaminar a base de dados em producao.

---

## O Assistente Flutuante e a Integracao com o Orquestrador ReAct

A aplicacao conta com o **Assistente Fiscal Inteligente Flutuante (Copilot)**, acessivel globalmente pelo atalho de teclado `Ctrl + K` ou pelo icone no canto inferior direito:

* **Navegacao por Linguagem Natural:** Interpretacao de comandos de voz e texto para alternancia instantanea entre as visoes do sistema.
* **Integracao com o Laço ReAct Central:** Comunicacao direta com o endpoint `POST /api/v1/agentes/chat-assistente-fiscal`, recebendo o parecer executivo fundamentado gerado pela API do Google Gemini.
* **Renderizacao de Indicadores em Badges:** Exibicao de metricas sintetizadas (ex: Divida Total, Renda Media IBGE, Acuracia do Modelo) em formato visual destacado.
* **Renderizacao de Cards Analiticos:** Componentes visuais detalhados contendo identificacao setorial, valores monetarios em reais, propostas de entrada, prazos de parcelamento e salvaguardas de capacidade contributiva.

---

## Recursos de Acessibilidade Universal (WCAG AAA)

A barra superior de acessibilidade disponibiliza ferramentas inclusivas:
* **Comando por Voz:** Reconhecimento de fala no navegador para navegacao assistida (`Alt + V`).
* **Leitor de Tela em Audio:** Sintese de voz dos elementos textuais e numericos da tela (`Alt + L`).
* **Controle de Contraste:** Alternancia entre paleta institucional padrao, modo simplificado e alto contraste para daltonismo (`Alt + C`).
* **Redimensionamento Tipografico:** Ajuste de escala de fontes entre 80% e 150%.
* **Encerramento Rapido:** Botao de retorno a tela inicial com alternancia simplificada de perfil.

---

## Governanca e Conformidade LGPD

O frontend incorpora instrumentos formais de conformidade com a Lei Geral de Protecao de Dados Pessoais (Lei 13.709/2018):
* **Banner de Consentimento de Cookies:** Painel para selecao granular de preferencias de telemetria, seguranca e sessao.
* **Modal de Termos de Privacidade e Sigilo Fiscal:** Documento institucional detalhando as bases legais do tratamento de dados publicos e tributarios.

---

## Estrutura de Diretorios

```text
sitrib-frontend/
├── index.html                          # Ponto de entrada HTML com fontes institucionais
├── package.json                        # Definicao de dependencias e scripts de producao
├── tsconfig.json                       # Configuracao do compilador TypeScript
├── vite.config.ts                      # Configuracao de build do Vite
├── docs/                               # Documentacao tecnica detalhada da interface
│   ├── arquitetura_e_fluxo.md
│   ├── guia_componentes_e_paginas.md
│   ├── guia_estilizacao_e_design.md
│   ├── integracao_com_backend.md
│   └── README.md
└── src/
    ├── App.tsx                         # Roteamento central e gerenciamento de abas
    ├── main.tsx                        # Bootstrap do React
    ├── components/                     # Componentes visuais reutilizaveis
    │   ├── AcessibilidadeBar.tsx       # Barra de acessibilidade WCAG AAA
    │   ├── AgenteFlutuanteCopilot.tsx  # Copilot flutuante com suporte a ReAct, badges e cards
    │   ├── CardsImoveisAnalitico.tsx   # Grade de imoveis com calculo de liquidez
    │   ├── CookieConsentBanner.tsx     # Banner de conformidade LGPD
    │   ├── MapaPalmasReal.tsx          # Mapa vetorial em Leaflet
    │   ├── TermosPrivacidadeModal.tsx  # Termos de uso e sigilo fiscal
    │   └── ...
    └── pages/                          # Visoes de negocio do sistema
        ├── Dashboard.tsx               # Painel de controle executivo
        ├── MacrorregioesView.tsx       # Inteligencia territorial e chat analitico
        ├── CapacidadeFairnessView.tsx  # Justica fiscal e analise de solvencia
        ├── FilaCobrancaView.tsx        # Max-Heap de devedores
        ├── MultasRevisaoView.tsx       # Revisao de encargos
        ├── BuscaFiscal.tsx             # Dossie cadastral
        ├── ReceitasPrefeituraView.tsx  # Transparencia das 182k receitas
        └── SimuladorTributario.tsx     # Simulador de aliquotas
```
