# Painel Minimalista de Tópicos Recursais · Galileu

Interface web minimalista (HTML, CSS e JavaScript puro) projetada para transformar a análise de pendências no sistema **Galileu (Justiça do Trabalho)** em um painel executivo de dois painéis: **lista priorizável à esquerda** e **tópicos recursais à direita**, com foco total em leitura rápida, controle de prazos e triagem assistida por IA.

> **100% local e privado:** Nenhum dado processual é enviado para o GitHub ou para servidores externos da ferramenta. Tudo roda no navegador do usuário e fica salvo exclusivamente no `localStorage` local.

---

## Principais Funcionalidades

### 1. Visualização em Dois Painéis (*Master-Detail*)
- **Painel Esquerdo (Processos):** Cards minimalistas com checkbox de **concluído**, exclusão manual (com opção **Desfazer**), número CNJ, classe, contador de tópicos (ícone SVG + tooltip) e indicador visual de complexidade.
- **Painel Direito (Tópicos Recursais):** Exibe cada tópico (Preliminar, Prejudicial e Mérito) em formato sanfona com opção de **expandir/recolher todos**, filtro por natureza, cópia rápida do número CNJ e link direto para abrir a minuta no Galileu.
- **Modo Foco:** Botão no topo para recolher a lista lateral e ler os tópicos em largura total.

### 2. Inteligência de Prazos
- Captura automaticamente a data da coluna **Prazo** na tela de Pendências (ignorando a coluna *Desde*).
- Recalcula os dias dinamicamente contra a data atual, mesmo sem nova extração.
- **Alertas visuais:** Prazos **vencidos** ou que **vencem hoje** recebem indicador pulsante animado e destaque discreto no card.
- **Filtros rápidos:** `Todos` · `Vencidos` · `Até 7d`.

### 3. Triagem IA + Filtro IA
- **Exportação otimizada (`Triagem IA`):** Gera um prompt trabalhista especializado (2º Grau) acompanhado dos dados limpos (sem IDs ou links internos) para análise de complexidade em modelos externos de IA.
- **Aplicação direta (`Filtro IA` + botão `+`):** Cole a resposta da IA para ranquear os processos do mais simples ao mais complexo, exibindo posição (`#1`, `#2`...), sinalização por cor (verde/amarelo/vermelho com tooltip) e justificativa jurídica no cabeçalho do processo.

### 4. Sincronização Inteligente e Backup Geral
- **Atualização de fila sem perder trabalho:** Ao importar uma nova extração de `/pendencias`, processos que saíram do Galileu são removidos automaticamente, novos processos entram e os dados existentes de **Filtro IA** e **Concluídos** são preservados.
- **Extração individual preservada:** Ao extrair uma única minuta (`/minuta/direcionamento/...`), apenas aquele processo é adicionado/atualizado sem apagar a fila.
- **Backup Geral (`Backup`):** Exporta um único arquivo `.json` com processos, prazos, tópicos, Filtro IA e processos concluídos para restaurar o ambiente em outro computador.

---

## Estrutura do Projeto

```text
Galileu_extractor/
├── index.html                    # Estrutura semântica do painel e modais
├── style.css                     # Estilo minimalista, layout 2 painéis e animações
├── app.js                        # Lógica, persistência, parser IA e Script Extrator embutido
├── README.md                     # Documentação do projeto
└── extensao-galileu-firefox/     # (Opcional) Extensão complementar para Firefox MV3
    ├── manifest.json
    ├── icon.svg
    ├── background.js
    ├── content.js
    ├── popup.html
    └── popup.js
