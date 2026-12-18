(() => {
  'use strict';

  const STORAGE_KEY = 'galileu_painel_topicos_v1';

  const PROMPT_TRIAGEM_PADRAO = `Atue como um Assessor Jurídico Sênior especializado em Direito do Trabalho (2º Grau / TRT - Recursos Ordinários).

Vou fornecer abaixo uma lista estruturada de processos trabalhistas com prazo, tópicos recursais e resumos das alegações.

Sua tarefa é analisar os temas de cada processo e RANQUEÁ-LOS estritamente do MAIS SIMPLES (mais rápido de analisar e minutar) para o MAIS COMPLEXO (maior carga probatória ou controvérsia jurídica).

Critérios jurídicos para a classificação:
1. MAIS SIMPLES (Baixa): matérias predominantemente de direito ou jurisprudência pacificada/Súmulas/Temas (ex.: justiça gratuita, honorários advocatícios ou periciais, correção monetária/ADC 58, preliminares formais evidentes como dialeticidade/deserção, reflexos padronizados) e menor volume de tópicos controvertidos.
2. INTERMEDIÁRIOS (Média): mistura de temas de direito com análise pontual de prova documental ou poucos tópicos fáticos delimitados.
3. MAIS COMPLEXOS (Alta): temas com alta densidade fático-probatória (ex.: insalubridade/periculosidade com impugnação de laudo, doença ocupacional/acidente de trabalho, horas extras/cartões de ponto/prova oral, assédio moral, vínculo empregatício, grupo econômico, recurso adesivo extenso ou múltiplos recursos).

Formato obrigatório da resposta (EM DUAS PARTES):

PARTE 1 — ANÁLISE LEGÍVEL:
- Lista numerada de 1 (mais simples) até o último (mais complexo), informando Nº do Processo, Prazo (destacando se vencido ou próximo), Complexidade (Baixa / Média / Alta), Qtd. de tópicos e justificativa curta (2 a 3 linhas).
- Ao final da Parte 1, destaque em 1 bloco curto quais processos formam o "Lote Rápido" ideal para começar o expediente (considerando simplicidade e eventuais prazos críticos).

PARTE 2 — BLOCO PARA COPIAR NO FILTRO IA (OBRIGATÓRIO):
Finalize sua resposta com EXATAMENTE um bloco de código JSON válido, contendo TODOS os processos analisados, na ordem exata do MAIS SIMPLES (primeiro item) para o MAIS COMPLEXO (último item), seguindo rigorosamente este formato (sem comentários e usando apenas o número CNJ do processo):

\`\`\`json
[
  {
    "numero": "0000000-00.0000.0.00.0000",
    "complexidade": "Baixa",
    "justificativa": "Resumo objetivo em 1 ou 2 frases explicando por que está nessa posição."
  }
]
\`\`\`
Os valores permitidos para "complexidade" são exclusivamente: "Baixa", "Média" ou "Alta".`;

  // Ícones SVG reutilizáveis
  const SVG = {
    arrowUp: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>`,
    arrowDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>`,
    arrowNeutral: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.45"><path d="M7 15l5 5 5-5"></path><path d="M7 9l5-5 5 5"></path></svg>`,
    copy: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
    external: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`,
    chevronDown: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>`,
    expandAll: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 8 12 3 17 8"></polyline><polyline points="7 16 12 21 17 16"></polyline></svg>`,
    collapseAll: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 4 12 9 17 4"></polyline><polyline points="7 20 12 15 17 20"></polyline></svg>`,
    sidebar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>`,
    sparkle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"></path></svg>`,
    calendar: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`,
    layers: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`,
    clock: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    bolt: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path></svg>`,
    dotSolid: `<svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><circle cx="6" cy="6" r="5"></circle></svg>`,
    dotHollow: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="6" cy="6" r="4"></circle></svg>`,
    check: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
  };

  // Estado da aplicação
  let estado = {
    atualizadoEm: null,
    processos: [],
    triagemIA: {
      atualizadoEm: null,
      itens: {}
    },
    concluidos: {},
    processoSelecionado: null,
    filtroTexto: '',
    filtroNatureza: 'todas',
    filtroPrazo: 'todos',      // 'todos' | 'vencidos' | 'proximos'
    ordemCampo: 'inteligente', // 'inteligente' | 'prazo' | 'topicos' | 'numero' | 'ia'
    ordemDirecao: 'asc',       // 'asc' | 'desc'
    ritmoDiario: 8,            // Média de tópicos por dia
    sidebarRecolhida: false,
    todosTopicosAbertos: true
  };

  let ultimoExcluido = null;

  // =========================================================================
  // 1. SCRIPT EXTRATOR (Coleta Número, Classe, PRAZO e Tópicos do Galileu)
  // =========================================================================
  function scriptExtratorGalileu() {
    (async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const limpar = (txt) => String(txt || '').replace(/\s+/g, ' ').trim();

      const ui = document.createElement('div');
      ui.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:999999;background:#4a154b;color:#fff;padding:12px 16px;border-radius:10px;font-family:sans-serif;font-size:13px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.3);max-width:380px;line-height:1.4;';
      ui.textContent = 'Extraindo processos, prazos e tópicos do Galileu...';
      document.body.appendChild(ui);

      function statusUI(msg, cor = '#4a154b') {
        ui.style.background = cor;
        ui.textContent = msg;
      }

      function normalizarNatureza(valor, titulo = '') {
        const v = limpar(valor).toLowerCase();
        if (v.includes('preliminar')) return 'Preliminar';
        if (v.includes('prejudicial')) return 'Prejudicial';
        if (v.includes('merito') || v.includes('mérito')) return 'Mérito';
        const t = limpar(titulo).toUpperCase();
        if (/^(N[ÃA]O CONHECIMENTO|PRELIMINAR|NULIDADE|CERCEAMENTO|INTEMPESTIVIDADE|DESER[ÇC][ÃA]O|INOVA[ÇC][ÃA]O)/.test(t)) {
          return 'Preliminar';
        }
        if (/^(PRESCRI[ÇC][ÃA]O|DECAD[ÊE]NCIA|PREJUDICIAL)/.test(t)) {
          return 'Prejudicial';
        }
        return 'Mérito';
      }

      function extrairTopicosDeJsonEmbutido(doc) {
        const scripts = Array.from(doc.querySelectorAll('script:not([src])'));
        const encontrados = [];
        for (const s of scripts) {
          const txt = s.textContent.trim();
          if (!txt.startsWith('{') || (!txt.includes('tipoMinuta') && !txt.includes('cabecalho'))) continue;
          try {
            const data = JSON.parse(txt);
            const visitados = new Set();
            const lerTexto = (v) => {
              if (!v) return '';
              if (typeof v === 'string') return limpar(v);
              if (typeof v === 'object') {
                return limpar(v.texto || v.resumo || v.alegacao || v.conteudo || v.descricao || '');
              }
              return '';
            };
            const lerOrigem = (no) => {
              const direto = limpar(no.origem || no.peca || no.ref || no.referencia || '');
              if (direto) return direto;
              const autorObj = no.autor || no.lados?.autor;
              if (autorObj && typeof autorObj === 'object') {
                const peca = limpar(autorObj.peca || autorObj.rotulo || autorObj.origem || '');
                const pg = autorObj.pagina || autorObj.pg || '';
                if (peca) return pg ? `${peca} · p. ${pg}` : peca;
              }
              return '';
            };

            const buscar = (no, secao = '') => {
              if (!no || typeof no !== 'object' || visitados.has(no)) return;
              visitados.add(no);
              if (Array.isArray(no)) {
                no.forEach((item) => buscar(item, secao));
                return;
              }
              const titulo = typeof no.titulo === 'string' ? limpar(no.titulo) : '';
              const pareceTopico =
                titulo &&
                !no.orgao &&
                (no.resumo || no.questao || no.sintese || no.natureza || no.autor || no.alegacao || no.lados);

              if (pareceTopico && !['RELATÓRIO', 'DISPOSITIVO'].includes(titulo.toUpperCase())) {
                let alegacao =
                  lerTexto(no.alegacao) ||
                  lerTexto(no.autor) ||
                  lerTexto(no.lados?.autor) ||
                  lerTexto(no.discussao?.autor) ||
                  '';
                let questao = limpar(no.questao || no.pergunta || no.ponto || no.sintese || no.resumo || '');

                if (questao && alegacao && questao.toLowerCase() === alegacao.toLowerCase()) {
                  questao = '';
                } else if (!alegacao && questao) {
                  alegacao = questao;
                  questao = '';
                }

                encontrados.push({
                  ordem: String(no.ordem || no.num || encontrados.length + 1),
                  natureza: normalizarNatureza(no.natureza || no.nat || no.secao || no.categoria || secao, titulo),
                  titulo,
                  questao,
                  alegacao,
                  origem: lerOrigem(no)
                });
                return;
              }

              for (const [chave, valor] of Object.entries(no)) {
                let proxSecao = secao;
                if (/preliminar/i.test(chave)) proxSecao = 'Preliminar';
                else if (/prejudicial/i.test(chave)) proxSecao = 'Prejudicial';
                else if (/m[eé]rito/i.test(chave)) proxSecao = 'Mérito';
                buscar(valor, proxSecao);
              }
            };
            buscar(data, '');
          } catch {}
        }
        return encontrados;
      }

      function extrairDeDirecionamento(doc, urlPagina, meta = {}) {
        const numeroDom = doc.querySelector('#copiar-numero')?.getAttribute('data-copiar');
        const numeroRegex = (doc.body?.textContent || '').match(/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/)?.[0];
        const numero = limpar(meta.numero || numeroDom || numeroRegex || 'Sem número');

        const ojTexto = limpar(doc.querySelector('#oj')?.textContent || '');
        const classe = limpar(meta.classe || ojTexto.split(' ')[0] || '');
        const idMatch = String(urlPagina).match(/direcionamento\/(\d+)/);
        const idProcessoGalileu = String(meta.idProcessoGalileu || (idMatch ? idMatch[1] : ''));

        let topicos = Array.from(doc.querySelectorAll('li.topico:not(.fixo)')).map((li, idx) => {
          const titulo = limpar(li.querySelector('.top-titulo')?.textContent);
          let questao = limpar(li.querySelector('.top-resumo')?.textContent);
          const sel = li.querySelector('select.sel-nat');
          const optSel = sel?.querySelector('option[selected]') || sel?.selectedOptions?.[0];
          const natureza = normalizarNatureza(optSel?.textContent || sel?.value || '', titulo);
          const origem = limpar(li.querySelector('.selo-link')?.textContent);
          let alegacao = limpar(
            li.querySelector('.parte.autor .parte-resumo, [data-lado-txt$="|autor"]')?.textContent
          );
          if (questao && alegacao && questao.toLowerCase() === alegacao.toLowerCase()) {
            questao = '';
          }
          return {
            ordem: limpar(li.querySelector('.top-num')?.textContent) || String(idx + 1),
            natureza,
            titulo,
            questao,
            alegacao,
            origem
          };
        }).filter((t) => t.titulo && !['RELATÓRIO', 'DISPOSITIVO'].includes(t.titulo.toUpperCase()));

        if (topicos.length === 0) {
          topicos = extrairTopicosDeJsonEmbutido(doc);
        }

        return {
          numero,
          classe,
          prazo: meta.prazo || '',
          idProcessoGalileu,
          urlDirecionamento: idProcessoGalileu
            ? `${location.origin}/minuta/direcionamento/${idProcessoGalileu}`
            : urlPagina,
          topicos
        };
      }

      function montarPayloadSeguro(spanEl) {
        if (typeof window.montar_payload === 'function') {
          const p = window.montar_payload(spanEl) || {};
          if (window.jQuery) {
            p.atividade = window.jQuery('#dados-uteis').data('atividade') || p.atividade || '';
          }
          return p;
        }
        const tr = spanEl.closest('tr');
        const dadosUteis = document.querySelector('#dados-uteis')?.dataset || {};
        const payload = {
          _csrf_token: document.querySelector('#csrf-token, input[name="_csrf_token"]')?.value || '',
          id_processo_pje: spanEl.dataset.idProcesso || '',
          ...dadosUteis
        };
        if (tr) {
          tr.querySelectorAll('[data-name]').forEach((el) => {
            payload[el.dataset.name] = limpar(el.textContent);
          });
        }
        return payload;
      }

      function baixarJson(payload, sufixo = '') {
        const hoje = new Date().toISOString().slice(0, 10);
        const nome = `galileu-topicos-${hoje}${sufixo}.json`;
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = nome;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return nome;
      }

      if (location.pathname.includes('/minuta/direcionamento')) {
        const item = extrairDeDirecionamento(document, location.href);
        const payload = {
          versao: 3,
          geradoEm: new Date().toISOString(),
          origem: 'direcionamento',
          processos: [item]
        };
        const nome = baixarJson(payload, `-${item.numero.slice(0, 7)}`);
        statusUI(`Concluído! ${item.topicos.length} tópico(s) salvos em ${nome}`, '#166534');
        setTimeout(() => ui.remove(), 6000);
        return;
      }

      if (!location.pathname.includes('/pendencias')) {
        statusUI('Abra a tela de Pendências ou uma Minuta no Galileu antes de executar.', '#92400e');
        setTimeout(() => ui.remove(), 6000);
        return;
      }

      const ths = Array.from(document.querySelectorAll('table thead th'));
      let idxPrazo = ths.findIndex((th) => limpar(th.textContent).toLowerCase().includes('prazo'));
      if (idxPrazo === -1) idxPrazo = 6;

      const linhas = Array.from(document.querySelectorAll('table tbody tr'));
      const prontosParaDirecionar = [];
      let totalGravadasOuOutras = 0;

      for (const tr of linhas) {
        const btnMinuta = tr.querySelector('span.gerar-minuta');
        if (!btnMinuta) continue;
        const tituloIcone = (btnMinuta.getAttribute('data-bs-title') || btnMinuta.getAttribute('aria-label') || '').toLowerCase();
        const ehDirecionamento =
          Boolean(btnMinuta.querySelector('.bi-signpost-split')) ||
          tituloIcone.includes('direcionamento');

        if (ehDirecionamento) {
          const celPrazo = tr.cells && tr.cells[idxPrazo] ? tr.cells[idxPrazo].textContent : '';
          const prazoMatch = celPrazo.match(/\d{2}\/\d{2}\/\d{4}/);
          prontosParaDirecionar.push({
            btnMinuta,
            numero: limpar(tr.querySelector('[data-name="nr_processo"]')?.textContent),
            classe: limpar(tr.querySelector('[data-name="classe"]')?.textContent),
            prazo: prazoMatch ? prazoMatch[0] : ''
          });
        } else {
          totalGravadasOuOutras++;
        }
      }

      if (prontosParaDirecionar.length === 0) {
        statusUI(
          `Nenhum processo aguardando direcionamento encontrado. (${totalGravadasOuOutras} minutas gravadas ou sem análise).`,
          '#92400e'
        );
        setTimeout(() => ui.remove(), 9000);
        return;
      }

      const parser = new DOMParser();
      const extraidos = [];

      for (let i = 0; i < prontosParaDirecionar.length; i++) {
        const item = prontosParaDirecionar[i];
        statusUI(`Lendo tópicos (${i + 1}/${prontosParaDirecionar.length}): ${item.numero}`);

        try {
          const payloadReq = montarPayloadSeguro(item.btnMinuta);
          const resInit = await fetch('/minuta/iniciar', {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: new URLSearchParams(payloadReq).toString()
          });
          if (!resInit.ok) continue;
          const resp = await resInit.json();
          if (resp.status === 'assumir') continue;

          let urlDirec = '';
          let idGalileu = '';
          if (resp.status === 'redirect' && resp.url && resp.url.includes('direcionamento')) {
            urlDirec = new URL(resp.url, location.origin).href;
            idGalileu = (resp.url.match(/direcionamento\/(\d+)/) || [])[1] || '';
          } else if (resp.id_processo) {
            idGalileu = String(resp.id_processo);
            urlDirec = `${location.origin}/minuta/direcionamento/${idGalileu}`;
          }

          if (!urlDirec) continue;

          const resPage = await fetch(urlDirec, { credentials: 'include' });
          if (resPage.ok) {
            const html = await resPage.text();
            const doc = parser.parseFromString(html, 'text/html');
            const dados = extrairDeDirecionamento(doc, urlDirec, {
              numero: item.numero,
              classe: item.classe,
              prazo: item.prazo,
              idProcessoGalileu: idGalileu
            });
            if (dados.topicos.length > 0) {
              extraidos.push(dados);
            }
          }
        } catch (err) {
          console.warn('Falha ao extrair processo', item.numero, err);
        }
        await sleep(300);
      }

      const payloadFinal = {
        versao: 3,
        geradoEm: new Date().toISOString(),
        origem: 'pendencias',
        processos: extraidos
      };

      const nome = baixarJson(payloadFinal);
      statusUI(
        `Pronto! ${extraidos.length} de ${prontosParaDirecionar.length} processo(s) salvos em ${nome}.`,
        '#166534'
      );
      setTimeout(() => ui.remove(), 9000);
    })();
  }

  function obterTextoScriptExtrator() {
    return `(${scriptExtratorGalileu.toString()})();`;
  }

  // =========================================================================
  // 2. TOOLTIP FLUTUANTE INSTANTÂNEO
  // =========================================================================
  const $ = (sel) => document.querySelector(sel);

  function inicializarTooltips() {
    const tipEl = $('#floating-tooltip');
    let alvoAtual = null;

    const posicionar = (el) => {
      const texto = el.getAttribute('data-tip');
      if (!texto) return;
      tipEl.textContent = texto;
      tipEl.classList.remove('hidden');

      const rect = el.getBoundingClientRect();
      const tipRect = tipEl.getBoundingClientRect();
      let left = rect.left + rect.width / 2;
      const margem = 10;
      const halfW = tipRect.width / 2;
      if (left - halfW < margem) left = halfW + margem;
      if (left + halfW > window.innerWidth - margem) left = window.innerWidth - halfW - margem;

      let top = rect.top - tipRect.height - 8;
      if (top < margem) top = rect.bottom + 8;

      tipEl.style.left = `${Math.round(left)}px`;
      tipEl.style.top = `${Math.round(top)}px`;
    };

    const esconder = () => {
      alvoAtual = null;
      tipEl.classList.add('hidden');
    };

    document.addEventListener('mouseover', (e) => {
      const alvo = e.target.closest('[data-tip]');
      if (!alvo) {
        if (alvoAtual) esconder();
        return;
      }
      if (alvo !== alvoAtual) {
        alvoAtual = alvo;
        posicionar(alvo);
      }
    });

    document.addEventListener('mouseout', (e) => {
      if (!alvoAtual) return;
      if (!e.relatedTarget || !alvoAtual.contains(e.relatedTarget)) {
        esconder();
      }
    });

    document.addEventListener('scroll', esconder, true);
    document.addEventListener('mousedown', esconder);
  }

  // =========================================================================
  // 3. INTELIGÊNCIA DE PRAZO + ALGORITMO HÍBRIDO DE PRIORIZAÇÃO
  // =========================================================================
  function parseDataBR(str) {
    const m = String(str || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return null;
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function formatarDataBR(dateObj) {
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const yyyy = dateObj.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function avaliarPrazo(prazoStr) {
    const dataPrazo = parseDataBR(prazoStr);
    if (!dataPrazo) {
      return {
        valido: false,
        dataTexto: '',
        timestamp: Infinity,
        diffDias: Infinity,
        status: 'sem_prazo',
        rotuloCurto: '',
        rotuloDetalhe: ''
      };
    }

    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const diffDias = Math.round((dataPrazo.getTime() - hoje.getTime()) / 86400000);

    if (diffDias < 0) {
      const atraso = Math.abs(diffDias);
      return {
        valido: true,
        dataTexto: prazoStr,
        timestamp: dataPrazo.getTime(),
        diffDias,
        status: 'vencido',
        rotuloCurto: `Vencido há ${atraso}d`,
        rotuloDetalhe: `Prazo ${prazoStr} · Vencido há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`
      };
    }

    if (diffDias === 0) {
      return {
        valido: true,
        dataTexto: prazoStr,
        timestamp: dataPrazo.getTime(),
        diffDias: 0,
        status: 'hoje',
        rotuloCurto: 'Vence hoje',
        rotuloDetalhe: `Prazo ${prazoStr} · Vence hoje`
      };
    }

    if (diffDias <= 7) {
      return {
        valido: true,
        dataTexto: prazoStr,
        timestamp: dataPrazo.getTime(),
        diffDias,
        status: 'urgente',
        rotuloCurto: `Vence em ${diffDias}d`,
        rotuloDetalhe: `Prazo ${prazoStr} · Vence em ${diffDias} ${diffDias === 1 ? 'dia' : 'dias'}`
      };
    }

    return {
      valido: true,
      dataTexto: prazoStr,
      timestamp: dataPrazo.getTime(),
      diffDias,
      status: 'ok',
      rotuloCurto: prazoStr,
      rotuloDetalhe: `Prazo ${prazoStr} · Vence em ${diffDias} dias`
    };
  }

  // Motor de Priorização Híbrida (Ritmo Diário + Prazo + Complexidade IA quando disponível)
  function calcularAnaliseInteligente(proc, ritmoDiario) {
    const ritmo = Math.max(1, Number(ritmoDiario) || 8);
    const qtd = Math.max(1, proc.qtdTotal || 1);

    let pesoIA = 1.0;
    let usaIA = false;
    let bonusOrdemIA = 0;

    if (proc.infoIA) {
      usaIA = true;
      const comp = normalizarBusca(proc.infoIA.complexidade);
      if (comp === 'baixa') pesoIA = 0.75;
      else if (comp === 'media') pesoIA = 1.0;
      else if (comp === 'alta') pesoIA = 1.35;
      bonusOrdemIA = (Number(proc.infoIA.ordem) || 50) * 0.06;
    }

    const diasEstimados = (qtd * pesoIA) / ritmo;
    const diasArred = Math.round(diasEstimados * 2) / 2;
    const diasFormatado = diasEstimados < 0.45
      ? '<0,5d'
      : `~${diasArred.toFixed(1).replace('.0', '').replace('.', ',')}d`;

    const prazo = proc.prazoInfo;
    const folga = prazo.valido ? (prazo.diffDias - diasEstimados) : Infinity;

    let faixa = 4;
    let scoreInterno = 0;
    let motivo = '';
    let critico = false;

    if (proc.concluido) {
      faixa = 5;
      scoreInterno = diasEstimados;
      motivo = 'Marcado como concluído (enviado ao final da fila)';
    } else if (prazo.valido && prazo.diffDias < 0) {
      // Faixa 1: Vencidos — mais atrasados primeiro, equilibrando rapidez para desafogar
      faixa = 1;
      critico = true;
      scoreInterno = (prazo.diffDias * 1.5) + (diasEstimados * 2.0) + bonusOrdemIA;
      motivo = `Vencido há ${Math.abs(prazo.diffDias)}d · prioridade imediata`;
    } else if (prazo.valido && folga <= 2) {
      // Faixa 2: Risco iminente de estourar o prazo pelo volume de trabalho
      faixa = 2;
      critico = true;
      scoreInterno = (folga * 10) + diasEstimados + bonusOrdemIA;
      motivo = folga <= 0
        ? `Prazo apertado (${prazo.diffDias}d) para o esforço estimado (${diasFormatado}) — comece já`
        : `Margem curta de ~${folga.toFixed(1).replace('.', ',')}d para o vencimento — risco de atraso`;
    } else if (prazo.valido && folga <= 7) {
      // Faixa 3: Atenção na semana
      faixa = 3;
      scoreInterno = (folga * 1.1) + (diasEstimados * 1.4) + bonusOrdemIA;
      motivo = `Vence em ${prazo.diffDias}d com folga de ~${folga.toFixed(1).replace('.', ',')}d`;
    } else {
      // Faixa 4: Prazo confortável — maximiza vazão priorizando ganhos rápidos + simplicidade IA
      faixa = 4;
      const desempatePrazo = prazo.valido ? Math.min(prazo.diffDias, 120) * 0.02 : 3;
      scoreInterno = (diasEstimados * 3.0) + (bonusOrdemIA * 4.0) + desempatePrazo;
      motivo = prazo.valido
        ? `Prazo folgado (${prazo.diffDias}d) · ganho rápido (${diasFormatado})`
        : `Sem prazo informado · ordenado por esforço estimado (${diasFormatado})`;
    }

    const scoreTotal = faixa * 10000 + scoreInterno;
    const tagIA = usaIA && proc.infoIA.complexidade ? ` · peso IA ${proc.infoIA.complexidade}` : '';
    const tooltip = `Estimativa: ${diasFormatado} (${proc.qtdTotal} tóp. no ritmo de ${ritmo}/dia${tagIA}). ${motivo}.`;

    return {
      diasEstimados,
      diasFormatado,
      folga,
      faixa,
      critico,
      scoreTotal,
      usaIA,
      motivo,
      tooltip
    };
  }

  function renderBadgePrazo(prazoInfo, modoDetalhe = false) {
    if (!prazoInfo || !prazoInfo.valido) return '';
    const texto = modoDetalhe ? prazoInfo.rotuloDetalhe : prazoInfo.rotuloCurto;
    const tip = escapeHtml(prazoInfo.rotuloDetalhe);

    if (prazoInfo.status === 'vencido') {
      return `<span class="badge-prazo badge-prazo-vencido" data-tip="${tip}"><span class="pulso-dot pulso-dot-vermelho" aria-hidden="true"></span><span>${escapeHtml(texto)}</span></span>`;
    }
    if (prazoInfo.status === 'hoje') {
      return `<span class="badge-prazo badge-prazo-hoje" data-tip="${tip}"><span class="pulso-dot pulso-dot-ambar" aria-hidden="true"></span><span>${escapeHtml(texto)}</span></span>`;
    }
    if (prazoInfo.status === 'urgente') {
      return `<span class="badge-prazo badge-prazo-urgente" data-tip="${tip}">${SVG.calendar}<span>${escapeHtml(texto)}</span></span>`;
    }
    return `<span class="badge-prazo badge-prazo-ok" data-tip="${tip}">${SVG.calendar}<span>${escapeHtml(texto)}</span></span>`;
  }

  // =========================================================================
  // 4. UTILITÁRIOS E PERSISTÊNCIA
  // =========================================================================
  const REGEX_CNJ = /\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/g;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizarBusca(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extrairNumeroCNJ(str) {
    const match = String(str || '').match(/\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}/);
    return match ? match[0] : String(str || '').trim();
  }

  function normalizarComplexidade(valor) {
    const v = normalizarBusca(valor);
    if (v.includes('baix') || v.includes('simpl')) return 'Baixa';
    if (v.includes('medi') || v.includes('intermed')) return 'Média';
    if (v.includes('alt') || v.includes('complex')) return 'Alta';
    return '';
  }

  function classeComplexidade(comp) {
    const c = normalizarBusca(comp);
    if (c === 'baixa') return 'comp-baixa';
    if (c === 'media') return 'comp-media';
    if (c === 'alta') return 'comp-alta';
    return '';
  }

  function inferirNaturezaExibicao(t) {
    const n = normalizarBusca(t.natureza);
    const tit = String(t.titulo || '').toUpperCase().trim();
    if (n.includes('preliminar')) return 'Preliminar';
    if (n.includes('prejudicial')) return 'Prejudicial';
    if (/^(N[ÃA]O CONHECIMENTO|PRELIMINAR|NULIDADE|CERCEAMENTO|INTEMPESTIVIDADE|DESER[ÇC][ÃA]O)/.test(tit)) {
      return 'Preliminar';
    }
    if (/^(PRESCRI[ÇC][ÃA]O|DECAD[ÊE]NCIA|PREJUDICIAL)/.test(tit)) {
      return 'Prejudicial';
    }
    return 'Mérito';
  }

  function classeNatureza(nat) {
    const n = normalizarBusca(nat);
    if (n.includes('preliminar')) return 'tag-preliminar';
    if (n.includes('prejudicial')) return 'tag-prejudicial';
    return 'tag-merito';
  }

  let toastTimer = null;
  function mostrarToast(msg, comBotaoDesfazer = false) {
    const el = $('#toast');
    el.innerHTML = '';

    const span = document.createElement('span');
    span.textContent = msg;
    el.appendChild(span);

    if (comBotaoDesfazer && ultimoExcluido) {
      const btnUndo = document.createElement('button');
      btnUndo.type = 'button';
      btnUndo.className = 'btn-toast-undo';
      btnUndo.textContent = 'Desfazer';
      btnUndo.addEventListener('click', desfazerUltimaExclusao);
      el.appendChild(btnUndo);
    }

    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), comBotaoDesfazer ? 5500 : 3600);
  }

  async function copiarTexto(texto, msgSucesso) {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast(msgSucesso);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      mostrarToast(msgSucesso);
    }
  }

  function temTriagemIA() {
    return Object.keys(estado.triagemIA?.itens || {}).length > 0;
  }

  function salvarLocal() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        versao: 5,
        atualizadoEm: estado.atualizadoEm,
        processos: estado.processos,
        triagemIA: estado.triagemIA,
        concluidos: estado.concluidos,
        preferencias: {
          ordemCampo: estado.ordemCampo,
          ordemDirecao: estado.ordemDirecao,
          ritmoDiario: estado.ritmoDiario
        }
      })
    );
  }

  function carregarLocal() {
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (!bruto) return;
      const dados = JSON.parse(bruto);
      if (Array.isArray(dados.processos)) {
        estado.processos = dados.processos;
        estado.atualizadoEm = dados.atualizadoEm || null;
      }
      if (dados.triagemIA && typeof dados.triagemIA === 'object') {
        estado.triagemIA = {
          atualizadoEm: dados.triagemIA.atualizadoEm || null,
          itens: dados.triagemIA.itens || {}
        };
      }
      if (dados.concluidos && typeof dados.concluidos === 'object') {
        estado.concluidos = dados.concluidos;
      }
      if (dados.preferencias) {
        if (['inteligente', 'prazo', 'topicos', 'numero', 'ia'].includes(dados.preferencias.ordemCampo)) {
          estado.ordemCampo = dados.preferencias.ordemCampo;
        }
        if (['asc', 'desc'].includes(dados.preferencias.ordemDirecao)) {
          estado.ordemDirecao = dados.preferencias.ordemDirecao;
        }
        const r = Number(dados.preferencias.ritmoDiario);
        if (r >= 1 && r <= 50) estado.ritmoDiario = Math.round(r);
      }
      if (estado.ordemCampo === 'ia' && !temTriagemIA()) {
        estado.ordemCampo = 'inteligente';
      }
    } catch {}
  }

  function exportarBackupGeral() {
    if (!estado.processos.length) {
      mostrarToast('Não há dados carregados para gerar backup.');
      return;
    }
    const backup = {
      versao: 5,
      tipoArquivo: 'backup_completo_galileu',
      exportadoEm: new Date().toISOString(),
      geradoEm: estado.atualizadoEm || new Date().toISOString(),
      processos: estado.processos,
      triagemIA: estado.triagemIA,
      concluidos: estado.concluidos,
      preferencias: {
        ordemCampo: estado.ordemCampo,
        ordemDirecao: estado.ordemDirecao,
        ritmoDiario: estado.ritmoDiario
      }
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `backup-geral-galileu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    const qtdIA = Object.keys(estado.triagemIA.itens || {}).length;
    const qtdConc = Object.keys(estado.concluidos || {}).filter((k) => estado.concluidos[k]).length;
    mostrarToast(`Backup Geral salvo! (${estado.processos.length} proc.${qtdIA ? ` · ${qtdIA} IA` : ''}${qtdConc ? ` · ${qtdConc} concl.` : ''})`);
  }

  function formatarData(iso) {
    if (!iso) return 'Nenhum dado carregado ainda';
    try {
      return 'Atualizado em ' + new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Dados carregados';
    }
  }

  // =========================================================================
  // 5. CONCLUÍDO E EXCLUSÃO MANUAL COM DESFAZER
  // =========================================================================
  function alternarConcluido(numero, marcado) {
    if (marcado) {
      estado.concluidos[numero] = true;
    } else {
      delete estado.concluidos[numero];
    }
    salvarLocal();
    renderizar();
  }

  function excluirProcessoManual(numero) {
    const idx = estado.processos.findIndex((p) => p.numero === numero);
    if (idx === -1) return;

    const proc = estado.processos[idx];
    const numLimpo = extrairNumeroCNJ(numero);
    ultimoExcluido = {
      proc,
      indice: idx,
      concluido: Boolean(estado.concluidos[numero]),
      iaKey: estado.triagemIA.itens[numero] ? numero : (estado.triagemIA.itens[numLimpo] ? numLimpo : null),
      iaItem: estado.triagemIA.itens[numero] || estado.triagemIA.itens[numLimpo] || null
    };

    estado.processos.splice(idx, 1);
    delete estado.concluidos[numero];
    if (ultimoExcluido.iaKey) {
      delete estado.triagemIA.itens[ultimoExcluido.iaKey];
    }
    if (estado.processoSelecionado === numero) {
      estado.processoSelecionado = null;
    }

    salvarLocal();
    renderizar();
    mostrarToast(`Processo ${numero} removido.`, true);
  }

  function desfazerUltimaExclusao() {
    if (!ultimoExcluido) return;
    const { proc, indice, concluido, iaKey, iaItem } = ultimoExcluido;
    const pos = Math.min(indice, estado.processos.length);
    estado.processos.splice(pos, 0, proc);
    if (concluido) estado.concluidos[proc.numero] = true;
    if (iaKey && iaItem) estado.triagemIA.itens[iaKey] = iaItem;
    estado.processoSelecionado = proc.numero;
    ultimoExcluido = null;

    salvarLocal();
    renderizar();
    mostrarToast(`Processo ${proc.numero} restaurado!`);
  }

  // =========================================================================
  // 6. PARSER DO FILTRO IA
  // =========================================================================
  function interpretarRespostaIA(textoBruto) {
    const texto = String(textoBruto || '').trim();
    if (!texto) return null;

    const itens = {};
    const candidatosJson = [];
    const blocosFenced = texto.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi);
    for (const m of blocosFenced) {
      if (m[1]) candidatosJson.push(m[1].trim());
    }

    const primeiroColchete = texto.indexOf('[');
    const ultimoColchete = texto.lastIndexOf(']');
    if (primeiroColchete !== -1 && ultimoColchete > primeiroColchete) {
      candidatosJson.push(texto.slice(primeiroColchete, ultimoColchete + 1));
    }
    candidatosJson.push(texto);

    for (const candidato of candidatosJson) {
      try {
        const parsed = JSON.parse(candidato);
        const lista = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.processos) ? parsed.processos : null);
        if (!lista || !lista.length) continue;

        let ordem = 1;
        for (const entry of lista) {
          const numBruto = typeof entry === 'string'
            ? entry
            : (entry?.numero || entry?.processo || entry?.nr_processo || '');
          const numero = extrairNumeroCNJ(numBruto);
          if (!numero || itens[numero]) continue;
          itens[numero] = {
            ordem: Number(entry?.posicao || entry?.ordem) || ordem,
            complexidade: typeof entry === 'object' ? normalizarComplexidade(entry?.complexidade || '') : '',
            justificativa: typeof entry === 'object' ? String(entry?.justificativa || entry?.motivo || '').trim() : ''
          };
          ordem++;
        }

        if (Object.keys(itens).length > 0) return itens;
      } catch {}
    }

    const encontrados = texto.match(REGEX_CNJ) || [];
    let ordem = 1;
    for (const num of encontrados) {
      if (itens[num]) continue;
      itens[num] = { ordem, complexidade: '', justificativa: '' };
      ordem++;
    }

    return Object.keys(itens).length > 0 ? itens : null;
  }

  // =========================================================================
  // 7. FILTRAGEM E ORDENAÇÃO
  // =========================================================================
  function enriquecerProcessos() {
    const mapaIA = estado.triagemIA?.itens || {};
    return estado.processos.map((proc) => {
      const topicosNorm = (proc.topicos || []).map((t) => ({
        ...t,
        naturezaNormalizada: inferirNaturezaExibicao(t)
      }));
      const numeroLimpo = extrairNumeroCNJ(proc.numero);
      const infoIA = mapaIA[proc.numero] || mapaIA[numeroLimpo] || null;
      const prazoInfo = avaliarPrazo(proc.prazo);
      const concluido = Boolean(estado.concluidos[proc.numero]);

      const base = {
        ...proc,
        topicosNorm,
        qtdTotal: topicosNorm.length,
        infoIA,
        prazoInfo,
        concluido
      };
      base.smartInfo = calcularAnaliseInteligente(base, estado.ritmoDiario);
      return base;
    });
  }

  function obterProcessosFiltradosEOrdenados() {
    const termo = normalizarBusca(estado.filtroTexto);
    const todosEnriquecidos = enriquecerProcessos();

    const qtdVencidos = todosEnriquecidos.filter((p) => p.prazoInfo.status === 'vencido').length;
    const qtdProximos = todosEnriquecidos.filter(
      (p) => p.prazoInfo.valido && p.prazoInfo.diffDias >= 0 && p.prazoInfo.diffDias <= 7
    ).length;

    $('#count-prazo-vencidos').textContent = String(qtdVencidos);
    $('#count-prazo-proximos').textContent = String(qtdProximos);
    $('#pulso-filtro-vencidos').classList.toggle('hidden', qtdVencidos === 0);
    document.querySelector('.prazo-pill-vencido').classList.toggle('tem-alerta', qtdVencidos > 0);

    const lista = todosEnriquecidos
      .filter((proc) => {
        if (estado.filtroPrazo === 'vencidos') return proc.prazoInfo.status === 'vencido';
        if (estado.filtroPrazo === 'proximos') {
          return proc.prazoInfo.valido && proc.prazoInfo.diffDias >= 0 && proc.prazoInfo.diffDias <= 7;
        }
        return true;
      })
      .map((proc) => {
        const numeroMatch = termo && normalizarBusca(proc.numero).includes(termo);
        const prazoMatch = termo && normalizarBusca(`${proc.prazo} ${proc.prazoInfo.rotuloDetalhe}`).includes(termo);
        const iaMatch = termo && proc.infoIA && normalizarBusca(`${proc.infoIA.complexidade} ${proc.infoIA.justificativa}`).includes(termo);
        const topicosBusca = !termo || numeroMatch || prazoMatch || iaMatch
          ? proc.topicosNorm
          : proc.topicosNorm.filter((t) =>
              normalizarBusca(`${t.titulo} ${t.questao} ${t.alegacao} ${t.origem}`).includes(termo)
            );
        return { ...proc, topicosBusca };
      })
      .filter((proc) => !termo || proc.topicosBusca.length > 0);

    const dir = estado.ordemDirecao === 'asc' ? 1 : -1;
    lista.sort((a, b) => {
      if (estado.ordemCampo === 'inteligente') {
        // Concluídos sempre ao final no modo Inteligente
        if (a.concluido !== b.concluido) return a.concluido ? 1 : -1;
        if (a.smartInfo.scoreTotal !== b.smartInfo.scoreTotal) {
          return (a.smartInfo.scoreTotal - b.smartInfo.scoreTotal) * dir;
        }
        return String(a.numero).localeCompare(String(b.numero));
      }
      if (estado.ordemCampo === 'prazo') {
        if (a.prazoInfo.valido && !b.prazoInfo.valido) return -1;
        if (!a.prazoInfo.valido && b.prazoInfo.valido) return 1;
        if (a.prazoInfo.valido && b.prazoInfo.valido && a.prazoInfo.timestamp !== b.prazoInfo.timestamp) {
          return (a.prazoInfo.timestamp - b.prazoInfo.timestamp) * dir;
        }
        return a.qtdTotal - b.qtdTotal;
      }
      if (estado.ordemCampo === 'ia') {
        const temA = Boolean(a.infoIA);
        const temB = Boolean(b.infoIA);
        if (temA && !temB) return -1;
        if (!temA && temB) return 1;
        if (temA && temB && a.infoIA.ordem !== b.infoIA.ordem) {
          return (a.infoIA.ordem - b.infoIA.ordem) * dir;
        }
        return a.qtdTotal - b.qtdTotal;
      }
      if (estado.ordemCampo === 'topicos') {
        if (a.qtdTotal !== b.qtdTotal) return (a.qtdTotal - b.qtdTotal) * dir;
        return String(a.numero).localeCompare(String(b.numero));
      }
      return String(a.numero).localeCompare(String(b.numero)) * dir;
    });

    return lista;
  }

  // =========================================================================
  // 8. OTIMIZAÇÃO PARA IA EXTERNA
  // =========================================================================
  function gerarDadosOtimizadosParaIA() {
    return obterProcessosFiltradosEOrdenados().map((p) => ({
      processo: p.classe ? `${p.classe} ${p.numero}` : p.numero,
      prazo: p.prazoInfo.valido ? p.prazoInfo.rotuloDetalhe : 'Não informado',
      qtd_topicos: p.qtdTotal,
      topicos: p.topicosNorm.map((t) => {
        const q = String(t.questao || '').trim();
        const a = String(t.alegacao || '').trim();
        const resumo =
          q && a && normalizarBusca(q) !== normalizarBusca(a)
            ? `${q} ${a}`
            : (a || q);
        return {
          natureza: t.naturezaNormalizada,
          titulo: t.titulo,
          resumo
        };
      })
    }));
  }

  function gerarTextoCompletoParaIA() {
    const promptBase = $('#ia-prompt-texto').value.trim() || PROMPT_TRIAGEM_PADRAO;
    const dados = gerarDadosOtimizadosParaIA();
    const blocos = dados
      .map((p) => {
        const linhasTopicos = p.topicos
          .map((t, i) => `  ${i + 1}. [${t.natureza}] ${t.titulo}${t.resumo ? ` — ${t.resumo}` : ''}`)
          .join('\n');
        return `PROCESSO: ${p.processo} | ${p.prazo} | ${p.qtd_topicos} tópico(s)\n${linhasTopicos}`;
      })
      .join('\n\n');

    return `${promptBase}\n\n--- DADOS DOS PROCESSOS ---\n\n${blocos}`;
  }

  // =========================================================================
  // 9. RENDERIZAÇÃO MINIMALISTA (DOIS PAINÉIS)
  // =========================================================================
  function atualizarControlesOrdenacao() {
    const botoes = {
      inteligente: $('#btn-sort-inteligente'),
      prazo: $('#btn-sort-prazo'),
      topicos: $('#btn-sort-topicos'),
      numero: $('#btn-sort-numero'),
      ia: $('#btn-sort-ia')
    };

    const setaAtual = estado.ordemDirecao === 'asc' ? SVG.arrowUp : SVG.arrowDown;

    Object.entries(botoes).forEach(([campo, btn]) => {
      const ativo = estado.ordemCampo === campo;
      btn.classList.toggle('active', ativo);
      btn.querySelector('.sort-arrow').innerHTML = ativo ? setaAtual : SVG.arrowNeutral;
    });

    // Atualiza etiqueta do modo híbrido (com ou sem IA) e ritmo diário
    const usaIA = temTriagemIA();
    $('#badge-smart-modo').textContent = usaIA ? 'IA + Prazo' : 'Prazo + Tóp.';
    $('#label-ritmo-diario').textContent = `${estado.ritmoDiario}/d`;
    $('#input-ritmo-diario').value = String(estado.ritmoDiario);
    document.querySelectorAll('.ritmo-chip').forEach((c) => {
      c.classList.toggle('ativo', Number(c.dataset.ritmo) === estado.ritmoDiario);
    });

    document.querySelectorAll('.prazo-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.prazo === estado.filtroPrazo);
    });

    const mapaIA = estado.triagemIA?.itens || {};
    const qtdClassificados = estado.processos.filter(
      (p) => Boolean(mapaIA[p.numero] || mapaIA[extrairNumeroCNJ(p.numero)])
    ).length;
    const badgeCount = $('#badge-ia-count');
    if (qtdClassificados > 0) {
      badgeCount.textContent = String(qtdClassificados);
      badgeCount.classList.remove('hidden');
    } else {
      badgeCount.classList.add('hidden');
    }

    const legendas = {
      inteligente: estado.ordemDirecao === 'asc'
        ? `Fila eficiente (${estado.ritmoDiario}/dia${usaIA ? ' · c/ IA' : ''})`
        : `Fila invertida (${estado.ritmoDiario}/dia)`,
      prazo: estado.ordemDirecao === 'asc' ? 'Prazos mais urgentes' : 'Prazos mais distantes',
      ia: estado.ordemDirecao === 'asc' ? 'IA: Mais simples primeiro' : 'IA: Mais complexos primeiro',
      topicos: estado.ordemDirecao === 'asc' ? 'Menos tópicos primeiro' : 'Mais tópicos primeiro',
      numero: estado.ordemDirecao === 'asc' ? 'Número crescente' : 'Número decrescente'
    };
    $('#sort-legenda').textContent = legendas[estado.ordemCampo] || '';
  }

  function renderSinalIA(infoIA, existeIA) {
    if (infoIA && infoIA.complexidade) {
      const c = normalizarBusca(infoIA.complexidade);
      const cls = c === 'baixa' ? 'sinal-ia-baixa' : (c === 'media' ? 'sinal-ia-media' : 'sinal-ia-alta');
      const tip = `Complexidade IA: ${infoIA.complexidade} · Posição #${infoIA.ordem}`;
      return `<span class="sinal-ia ${cls}" data-tip="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}">${SVG.dotSolid}</span>`;
    }
    if (existeIA && !infoIA) {
      const tip = 'Novo processo — ainda sem classificação no Filtro IA';
      return `<span class="sinal-ia sinal-ia-pendente" data-tip="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}">${SVG.dotHollow}</span>`;
    }
    return '';
  }

  function renderizarSidebar(lista) {
    const totalConcluidos = lista.filter((p) => p.concluido).length;
    const sufixoConc = totalConcluidos > 0 ? ` · ${totalConcluidos} concl.` : '';
    $('#contagem-lateral').textContent = `${lista.length} proc.${sufixoConc}`;

    const ul = $('#lista-lateral');
    if (lista.length === 0) {
      ul.innerHTML = `<li style="padding:18px 12px;font-size:0.84rem;color:var(--text-subtle);text-align:center;">Nenhum processo encontrado para este filtro.</li>`;
      return;
    }

    const existeIA = temTriagemIA();
    const modoInteligente = estado.ordemCampo === 'inteligente';

    ul.innerHTML = lista
      .map((proc) => {
        const ativo = proc.numero === estado.processoSelecionado;
        const vencidoClass = proc.prazoInfo.status === 'vencido' && !proc.concluido ? 'item-vencido' : '';
        const riscoClass = proc.smartInfo.faixa === 2 && !proc.concluido ? 'item-risco' : '';
        const concluidoClass = proc.concluido ? 'item-concluido' : '';

        const rankHtml = proc.infoIA
          ? `<span class="badge-rank-ia" data-tip="Posição #${escapeHtml(proc.infoIA.ordem)} na Triagem IA">#${escapeHtml(proc.infoIA.ordem)}</span>`
          : '';

        const sinalIAHtml = renderSinalIA(proc.infoIA, existeIA);
        const tipTopicos = `${proc.qtdTotal} ${proc.qtdTotal === 1 ? 'tópico recursal' : 'tópicos recursais'}`;
        const sinalTopicosHtml = `<span class="sinal-topicos" data-tip="${escapeHtml(tipTopicos)}" aria-label="${escapeHtml(tipTopicos)}">${SVG.layers}<span>${proc.qtdTotal}</span></span>`;

        const esforcoCriticoClass = proc.smartInfo.faixa === 2 && !proc.concluido ? 'esforco-critico' : '';
        const sinalEsforcoHtml = modoInteligente
          ? `<span class="sinal-esforco ${esforcoCriticoClass}" data-tip="${escapeHtml(proc.smartInfo.tooltip)}">${SVG.clock}<span>${escapeHtml(proc.smartInfo.diasFormatado)}</span></span>`
          : '';

        const prazoBadgeHtml = renderBadgePrazo(proc.prazoInfo, false);
        const tipCheck = proc.concluido ? 'Concluído (clique para desmarcar)' : 'Marcar processo como concluído';

        return `
          <li>
            <div class="proc-item ${ativo ? 'ativo' : ''} ${vencidoClass} ${riscoClass} ${concluidoClass}" data-numero="${escapeHtml(proc.numero)}" role="option" tabindex="0" aria-selected="${ativo}">
              <div class="proc-item-linha1">
                <div class="proc-item-id">
                  <input
                    type="checkbox"
                    class="proc-check"
                    data-check-numero="${escapeHtml(proc.numero)}"
                    data-tip="${escapeHtml(tipCheck)}"
                    aria-label="${escapeHtml(tipCheck)}"
                    ${proc.concluido ? 'checked' : ''}
                  />
                  ${proc.classe ? `<span class="badge-classe">${escapeHtml(proc.classe)}</span>` : ''}
                  <button
                    type="button"
                    class="proc-item-num-btn"
                    data-copiar-num="${escapeHtml(proc.numero)}"
                    data-tip="Clique para copiar o número"
                    aria-label="Copiar número do processo ${escapeHtml(proc.numero)}"
                  >${escapeHtml(proc.numero)}</button>
                </div>

                <button
                  type="button"
                  class="btn-excluir-proc"
                  data-excluir-numero="${escapeHtml(proc.numero)}"
                  data-tip="Excluir processo manualmente"
                  aria-label="Excluir processo ${escapeHtml(proc.numero)}"
                >${SVG.trash}</button>
              </div>

              <div class="proc-item-linha2">
                <div class="proc-sinais">
                  ${rankHtml}
                  ${sinalIAHtml}
                  ${sinalTopicosHtml}
                  ${sinalEsforcoHtml}
                </div>
                ${prazoBadgeHtml}
              </div>
            </div>
          </li>
        `;
      })
      .join('');
  }

  function renderizarDetalhe(lista) {
    const container = $('#painel-detalhe');
    const proc = lista.find((p) => p.numero === estado.processoSelecionado);

    if (!proc) {
      container.innerHTML = `
        <div class="detalhe-vazio">
          <p style="margin:0;">Nenhum processo selecionado. Ajuste os filtros ao lado ou selecione um item da lista.</p>
        </div>
      `;
      return;
    }

    const natFiltro = estado.filtroNatureza;
    const topicosVisiveis = proc.topicosBusca.filter((t) =>
      natFiltro === 'todas' || normalizarBusca(t.naturezaNormalizada) === normalizarBusca(natFiltro)
    );

    const pillsHtml = ['todas', 'Preliminar', 'Prejudicial', 'Mérito']
      .map((nat) => {
        const label = nat === 'todas' ? `Todas (${proc.topicosBusca.length})` : nat;
        const active = natFiltro === nat ? 'active' : '';
        return `<button type="button" class="pill ${active}" data-natureza="${nat}">${label}</button>`;
      })
      .join('');

    const btnExpandirSidebar = estado.sidebarRecolhida
      ? `<button type="button" class="btn-mini" id="btn-detalhe-mostrar-lista">${SVG.sidebar}<span>Mostrar processos</span></button>`
      : '';

    const linkGalileu = proc.urlDirecionamento
      ? `<a class="btn-mini" href="${escapeHtml(proc.urlDirecionamento)}" target="_blank" rel="noopener">${SVG.external}<span>Abrir no Galileu</span></a>`
      : '';

    const btnToggleTodos = `
      <button type="button" class="btn-mini" id="btn-toggle-todos-topicos">
        ${estado.todosTopicosAbertos ? SVG.collapseAll : SVG.expandAll}
        <span>${estado.todosTopicosAbertos ? 'Recolher tópicos' : 'Expandir tópicos'}</span>
      </button>
    `;

    const prazoDetalheHtml = renderBadgePrazo(proc.prazoInfo, true);
    const concluidoBadgeHtml = proc.concluido
      ? `<span class="badge-concluido-detalhe">${SVG.check}<span>Concluído</span></span>`
      : '';
    const headerVencidoClass = proc.prazoInfo.status === 'vencido' && !proc.concluido ? 'header-vencido' : '';

    // Faixa discreta explicando a estimativa de tempo no modo Ordem Inteligente
    const smartStripHtml = estado.ordemCampo === 'inteligente'
      ? `<div class="detalhe-smart-strip">${SVG.bolt}<span>Esforço estimado: <strong>${escapeHtml(proc.smartInfo.diasFormatado)}</strong> (${proc.qtdTotal} tóp. no ritmo de ${estado.ritmoDiario}/dia${proc.smartInfo.usaIA && proc.infoIA?.complexidade ? ` · peso IA ${escapeHtml(proc.infoIA.complexidade)}` : ''}) — ${escapeHtml(proc.smartInfo.motivo)}</span></div>`
      : '';

    let boxIAHtml = '';
    if (proc.infoIA) {
      const badgeComp = proc.infoIA.complexidade
        ? `<span class="badge-comp ${classeComplexidade(proc.infoIA.complexidade)}">Complexidade ${escapeHtml(proc.infoIA.complexidade)}</span>`
        : '';
      boxIAHtml = `
        <div class="detalhe-ia-box">
          <div class="detalhe-ia-head">
            ${SVG.sparkle}
            <span>Triagem IA · Posição #${escapeHtml(proc.infoIA.ordem)}</span>
            ${badgeComp}
          </div>
          ${proc.infoIA.justificativa ? `<p class="detalhe-ia-texto">${escapeHtml(proc.infoIA.justificativa)}</p>` : ''}
        </div>
      `;
    }

    const cardsHtml = topicosVisiveis.length
      ? topicosVisiveis
          .map((t, idx) => {
            const q = String(t.questao || '').trim();
            const a = String(t.alegacao || '').trim();
            const duplicado = q && a && normalizarBusca(q) === normalizarBusca(a);
            const questaoExibir = duplicado ? '' : q;
            const alegacaoExibir = a || (duplicado ? q : '');
            const abertoClass = estado.todosTopicosAbertos ? 'aberto' : '';

            return `
              <article class="topico-card ${abertoClass}">
                <button type="button" class="topico-head-btn" aria-expanded="${estado.todosTopicosAbertos}">
                  <div class="topico-head-main">
                    <div class="topico-meta-row">
                      <span class="tag-natureza ${classeNatureza(t.naturezaNormalizada)}">${escapeHtml(t.naturezaNormalizada)}</span>
                      ${t.origem ? `<span class="tag-origem">· ${escapeHtml(t.origem)}</span>` : ''}
                    </div>
                    <h3 class="topico-titulo">${escapeHtml(t.ordem || String(idx + 1))}. ${escapeHtml(t.titulo)}</h3>
                  </div>
                  <span class="topico-chevron" aria-hidden="true">${SVG.chevronDown}</span>
                </button>
                <div class="topico-body">
                  ${questaoExibir ? `<p class="topico-questao">${escapeHtml(questaoExibir)}</p>` : ''}
                  ${alegacaoExibir ? `<div class="topico-alegacao"><strong>Resumo da alegação</strong>${escapeHtml(alegacaoExibir)}</div>` : ''}
                </div>
              </article>
            `;
          })
          .join('')
      : `<div class="detalhe-vazio"><p style="margin:0;">Nenhum tópico desta natureza para este processo.</p></div>`;

    container.innerHTML = `
      <div class="detalhe-wrap">
        <header class="detalhe-header ${headerVencidoClass}">
          <div class="detalhe-header-top">
            <div class="detalhe-id-group">
              ${btnExpandirSidebar}
              ${proc.classe ? `<span class="badge-classe">${escapeHtml(proc.classe)}</span>` : ''}
              <span class="detalhe-numero">${escapeHtml(proc.numero)}</span>
              ${prazoDetalheHtml}
              ${concluidoBadgeHtml}
            </div>
            <div class="detalhe-acoes">
              <button type="button" class="btn-mini btn-copiar-num" data-numero="${escapeHtml(proc.numero)}">${SVG.copy}<span>Copiar nº</span></button>
              ${linkGalileu}
            </div>
          </div>

          ${smartStripHtml}
          ${boxIAHtml}

          <div class="detalhe-header-bottom">
            <div class="pills" role="group" aria-label="Filtrar tópicos por natureza">${pillsHtml}</div>
            ${btnToggleTodos}
          </div>
        </header>

        <div class="topicos-stack">${cardsHtml}</div>
      </div>
    `;
  }

  function renderizar() {
    $('#status-atualizacao').textContent = formatarData(estado.atualizadoEm);

    const temDados = estado.processos.length > 0;
    $('#empty-state').classList.toggle('hidden', temDados);
    $('#workspace').classList.toggle('hidden', !temDados);
    $('#btn-toggle-sidebar').classList.toggle('hidden', !temDados);
    $('#btn-abrir-ia').classList.toggle('hidden', !temDados);
    $('#btn-backup-rapido').classList.toggle('hidden', !temDados);

    $('#workspace').classList.toggle('sidebar-recolhida', estado.sidebarRecolhida);
    $('#btn-toggle-sidebar').setAttribute('aria-expanded', String(!estado.sidebarRecolhida));
    $('#btn-toggle-sidebar').classList.toggle('ativo', !estado.sidebarRecolhida);

    if (!temDados) return;

    atualizarControlesOrdenacao();
    const lista = obterProcessosFiltradosEOrdenados();

    if (lista.length > 0 && !lista.some((p) => p.numero === estado.processoSelecionado)) {
      estado.processoSelecionado = lista[0].numero;
    } else if (lista.length === 0) {
      estado.processoSelecionado = null;
    }

    renderizarSidebar(lista);
    renderizarDetalhe(lista);
  }

  // =========================================================================
  // 10. SINCRONIZAÇÃO INTELIGENTE DE IMPORTAÇÃO E BACKUP
  // =========================================================================
  function processarJsonImportado(conteudoTexto) {
    let json;
    try {
      json = JSON.parse(conteudoTexto);
    } catch {
      mostrarToast('Arquivo inválido: não é um JSON válido.');
      return;
    }

    const novosBrutos = Array.isArray(json) ? json : json.processos;
    if (!Array.isArray(novosBrutos)) {
      mostrarToast('Formato não reconhecido. Use um JSON do Galileu ou um Backup Geral.');
      return;
    }

    const novos = novosBrutos.filter((p) => p && p.numero);
    const origemStr = String(json?.origem || '').toLowerCase();
    const ehBackupCompleto =
      json?.tipoArquivo === 'backup_completo_galileu' ||
      Boolean(json?.triagemIA?.itens) ||
      Boolean(json?.concluidos);
    const ehExtracaoIndividual = origemStr.includes('direcionamento');
    const sincronizarFila = $('#check-sincronizar-fila').checked;

    const mapaAntigo = new Map(estado.processos.map((p) => [p.numero, p]));
    let msgFinal = '';

    if (ehBackupCompleto) {
      estado.processos = novos;
      estado.triagemIA = {
        atualizadoEm: json.triagemIA?.atualizadoEm || null,
        itens: json.triagemIA?.itens || {}
      };
      estado.concluidos = json.concluidos && typeof json.concluidos === 'object' ? { ...json.concluidos } : {};
      if (json.preferencias) {
        if (['inteligente', 'prazo', 'topicos', 'numero', 'ia'].includes(json.preferencias.ordemCampo)) {
          if (json.preferencias.ordemCampo !== 'ia' || temTriagemIA()) {
            estado.ordemCampo = json.preferencias.ordemCampo;
            estado.ordemDirecao = json.preferencias.ordemDirecao || 'asc';
          }
        }
        const r = Number(json.preferencias.ritmoDiario);
        if (r >= 1 && r <= 50) estado.ritmoDiario = Math.round(r);
      }
      const qtdIA = Object.keys(estado.triagemIA.itens).length;
      msgFinal = `Backup restaurado! ${novos.length} processo(s)${qtdIA ? ` · ${qtdIA} no Filtro IA` : ''}.`;
    } else if (ehExtracaoIndividual || !sincronizarFila) {
      const mapa = new Map(mapaAntigo);
      let adicionados = 0;
      novos.forEach((p) => {
        const antigo = mapa.get(p.numero);
        if (!antigo) adicionados++;
        mapa.set(p.numero, { ...p, prazo: p.prazo || antigo?.prazo || '' });
      });
      estado.processos = Array.from(mapa.values());
      msgFinal = ehExtracaoIndividual
        ? `Processo ${novos[0]?.numero || ''} atualizado (fila e Filtro IA preservados)!`
        : `${novos.length} processo(s) mesclado(s) (${adicionados} novo(s)).`;
    } else {
      const setNovosNumeros = new Set(novos.map((p) => p.numero));
      const setNovosCNJ = new Set(novos.map((p) => extrairNumeroCNJ(p.numero)));

      let qtdAdicionados = 0;
      let qtdRemovidos = 0;

      mapaAntigo.forEach((_v, num) => {
        if (!setNovosNumeros.has(num)) qtdRemovidos++;
      });

      estado.processos = novos.map((p) => {
        const antigo = mapaAntigo.get(p.numero);
        if (!antigo) qtdAdicionados++;
        return {
          ...p,
          prazo: p.prazo || antigo?.prazo || ''
        };
      });

      const itensIAPreservados = {};
      Object.entries(estado.triagemIA.itens || {}).forEach(([chave, val]) => {
        if (setNovosNumeros.has(chave) || setNovosCNJ.has(extrairNumeroCNJ(chave))) {
          itensIAPreservados[chave] = val;
        }
      });
      estado.triagemIA.itens = itensIAPreservados;

      const concluidosPreservados = {};
      Object.entries(estado.concluidos || {}).forEach(([num, val]) => {
        if (val && setNovosNumeros.has(num)) {
          concluidosPreservados[num] = true;
        }
      });
      estado.concluidos = concluidosPreservados;

      if (estado.ordemCampo === 'ia' && !temTriagemIA()) {
        estado.ordemCampo = 'inteligente';
      }

      const partes = [];
      if (qtdAdicionados > 0) partes.push(`${qtdAdicionados} novo(s)`);
      if (qtdRemovidos > 0) partes.push(`${qtdRemovidos} removido(s)`);
      const resumoMudancas = partes.length ? ` (${partes.join(', ')})` : ' (sem alterações na lista)';
      msgFinal = `Fila sincronizada: ${novos.length} proc.${resumoMudancas}. Filtro IA preservado!`;
    }

    estado.atualizadoEm = json.geradoEm || new Date().toISOString();
    salvarLocal();
    fecharModais();
    renderizar();
    mostrarToast(msgFinal);
  }

  function lerArquivo(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => processarJsonImportado(e.target.result);
    reader.readAsText(file, 'utf-8');
  }

  function abrirModalAtualizar() {
    $('#modal-atualizar').classList.remove('hidden');
  }

  function abrirModalIA() {
    const dados = gerarDadosOtimizadosParaIA();
    const totalTopicos = dados.reduce((acc, p) => acc + p.qtd_topicos, 0);
    $('#ia-resumo-dados').textContent =
      `Pronto para enviar ${dados.length} processo(s) com prazos e ${totalTopicos} tópico(s). A IA devolverá a análise e o bloco JSON final para o Filtro IA.`;
    if (!$('#ia-prompt-texto').value.trim()) {
      $('#ia-prompt-texto').value = PROMPT_TRIAGEM_PADRAO;
    }
    $('#modal-ia').classList.remove('hidden');
  }

  function abrirModalAplicarIA() {
    const qtdAtual = Object.keys(estado.triagemIA?.itens || {}).length;
    $('#status-ia-modal').innerHTML = qtdAtual > 0
      ? `Há <strong>${qtdAtual} processo(s)</strong> classificados no Filtro IA. Cole a nova resposta da IA abaixo para atualizar:`
      : `Cole abaixo o <strong>bloco JSON</strong> gerado no final da resposta da IA (ou a resposta inteira).`;
    $('#input-texto-ia').value = '';
    $('#modal-aplicar-ia').classList.remove('hidden');
    setTimeout(() => $('#input-texto-ia').focus(), 40);
  }

  function fecharModais() {
    $('#modal-atualizar').classList.add('hidden');
    $('#modal-ia').classList.add('hidden');
    $('#modal-aplicar-ia').classList.add('hidden');
  }

  function carregarExemplo() {
    const deslocarDias = (dias) => {
      const d = new Date();
      d.setDate(d.getDate() + dias);
      return formatarDataBR(d);
    };

    // Gera 18 tópicos de exemplo para ilustrar um processo longo com prazo apertado
    const topicosLongos = Array.from({ length: 18 }, (_, i) => ({
      ordem: String(i + 1),
      natureza: i === 0 ? 'Preliminar' : 'Mérito',
      titulo: i === 0
        ? 'NULIDADE POR CERCEAMENTO DE DEFESA'
        : `MATÉRIA RECURSAL CONTROVERTIDA #${i + 1}`,
      questao: `Discussão fático-probatória referente ao capítulo ${i + 1} da sentença.`,
      alegacao: `A parte recorrente impugna a análise da prova oral e documental produzida nos autos quanto ao ponto ${i + 1}.`,
      origem: `Recurso Ordinário · p. ${i + 2}`
    }));

    estado.processos = [
      {
        numero: '0000079-55.2026.5.23.0081',
        classe: 'ROT',
        prazo: deslocarDias(-5),
        urlDirecionamento: '',
        topicos: [
          {
            ordem: '1',
            natureza: 'Mérito',
            titulo: 'JUSTIÇA GRATUITA. DECLARAÇÃO DE HIPOSSUFICIÊNCIA',
            questao: 'Se basta a declaração de hipossuficiência para concessão da justiça gratuita ao reclamante.',
            alegacao: 'A reclamada impugna o deferimento da gratuidade de justiça alegando remuneração superior a 40% do teto do RGPS.',
            origem: 'Recurso Ordinário · p. 4'
          },
          {
            ordem: '2',
            natureza: 'Mérito',
            titulo: 'HONORÁRIOS ADVOCATÍCIOS SUCUMBENCIAIS. PERCENTUAL',
            questao: 'Se merece redução o percentual arbitrado em sentença.',
            alegacao: 'Requer a redução dos honorários sucumbenciais para 5% nos termos do art. 791-A da CLT.',
            origem: 'Recurso Ordinário · p. 7'
          }
        ]
      },
      {
        numero: '0000884-11.2024.5.23.0038',
        classe: 'ROT',
        prazo: deslocarDias(4), // Vence em 4 dias com 18 tópicos (~2,5 a 3d) -> Sobe como Risco de Atraso!
        urlDirecionamento: '',
        topicos: topicosLongos
      },
      {
        numero: '0000356-05.2026.5.23.0006',
        classe: 'ROT',
        prazo: deslocarDias(35), // Folgado e rápido (2 tópicos) -> Quick Win!
        urlDirecionamento: '',
        topicos: [
          {
            ordem: '1',
            natureza: 'Mérito',
            titulo: 'CORREÇÃO MONETÁRIA E JUROS. ADC 58 DO STF',
            questao: 'Adequação dos critérios de atualização monetária à decisão vinculante do STF.',
            alegacao: 'Requer aplicação estrita do IPCA-E na fase pré-judicial e taxa SELIC a partir do ajuizamento.',
            origem: 'Recurso Ordinário · p. 3'
          },
          {
            ordem: '2',
            natureza: 'Mérito',
            titulo: 'CONTRIBUIÇÃO PREVIDENCIÁRIA. FATO GERADOR',
            questao: 'Definição do fato gerador para incidência de juros e multa previdenciária.',
            alegacao: 'Sustenta a aplicação da Súmula 368 do TST quanto à prestação de serviços.',
            origem: 'Recurso Ordinário · p. 6'
          }
        ]
      },
      {
        numero: '0001644-06.2025.5.23.0076',
        classe: 'ROT',
        prazo: deslocarDias(32), // Folgado, porém longo (11 tópicos) -> vem depois do Quick Win
        urlDirecionamento: '',
        topicos: topicosLongos.slice(0, 11)
      }
    ];
    estado.triagemIA = { atualizadoEm: null, itens: {} };
    estado.concluidos = {};
    estado.atualizadoEm = new Date().toISOString();
    estado.processoSelecionado = null;
    estado.ordemCampo = 'inteligente';
    estado.ordemDirecao = 'asc';
    renderizar();
    mostrarToast('Exemplo carregado na Ordem Inteligente! Clique nos números para copiar e passe o mouse em ~2,5d.');
  }

  function alternarOrdenacao(campo) {
    if (campo === 'ia' && !temTriagemIA()) {
      abrirModalAplicarIA();
      return;
    }
    if (estado.ordemCampo === campo) {
      estado.ordemDirecao = estado.ordemDirecao === 'asc' ? 'desc' : 'asc';
    } else {
      estado.ordemCampo = campo;
      estado.ordemDirecao = 'asc';
    }
    salvarLocal();
    renderizar();
  }

  function atualizarRitmoDiario(novoValor) {
    const n = Math.max(1, Math.min(50, Math.round(Number(novoValor) || 8)));
    estado.ritmoDiario = n;
    estado.ordemCampo = 'inteligente';
    estado.ordemDirecao = 'asc';
    salvarLocal();
    renderizar();
  }

  function registrarEventos() {
    const acaoCopiarScript = () =>
      copiarTexto(obterTextoScriptExtrator(), 'Script Extrator copiado! Cole no Console (F12) do Galileu.');

    $('#btn-copiar-rapido').addEventListener('click', acaoCopiarScript);
    $('#btn-empty-copiar').addEventListener('click', acaoCopiarScript);
    $('#btn-modal-copiar').addEventListener('click', acaoCopiarScript);

    $('#btn-abrir-modal').addEventListener('click', abrirModalAtualizar);
    $('#btn-empty-importar').addEventListener('click', abrirModalAtualizar);
    $('#btn-abrir-ia').addEventListener('click', abrirModalIA);
    $('#btn-backup-rapido').addEventListener('click', exportarBackupGeral);
    $('#btn-exportar-backup').addEventListener('click', exportarBackupGeral);

    $('#btn-fechar-modal').addEventListener('click', fecharModais);
    $('#btn-fechar-ia').addEventListener('click', fecharModais);
    $('#btn-fechar-aplicar-ia').addEventListener('click', fecharModais);
    $('#btn-carregar-exemplo').addEventListener('click', carregarExemplo);

    $('#btn-ia-ir-aplicar').addEventListener('click', () => {
      fecharModais();
      abrirModalAplicarIA();
    });

    $('#btn-toggle-sidebar').addEventListener('click', () => {
      estado.sidebarRecolhida = !estado.sidebarRecolhida;
      renderizar();
    });

    [$('#modal-atualizar'), $('#modal-ia'), $('#modal-aplicar-ia')].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) fecharModais();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        fecharModais();
        $('#ritmo-popover').classList.add('hidden');
        $('#btn-ritmo-diario').classList.remove('aberto');
        $('#btn-ritmo-diario').setAttribute('aria-expanded', 'false');
      }
    });

    // Ordenação + Popover de Ritmo Diário
    $('#btn-sort-inteligente').addEventListener('click', () => alternarOrdenacao('inteligente'));
    $('#btn-sort-prazo').addEventListener('click', () => alternarOrdenacao('prazo'));
    $('#btn-sort-topicos').addEventListener('click', () => alternarOrdenacao('topicos'));
    $('#btn-sort-numero').addEventListener('click', () => alternarOrdenacao('numero'));
    $('#btn-sort-ia').addEventListener('click', () => alternarOrdenacao('ia'));
    $('#btn-add-ia').addEventListener('click', abrirModalAplicarIA);

    $('#btn-ritmo-diario').addEventListener('click', () => {
      const pop = $('#ritmo-popover');
      const aberto = pop.classList.toggle('hidden') === false;
      $('#btn-ritmo-diario').classList.toggle('aberto', aberto);
      $('#btn-ritmo-diario').setAttribute('aria-expanded', String(aberto));
      if (aberto) $('#input-ritmo-diario').focus();
    });

    $('#input-ritmo-diario').addEventListener('change', (e) => {
      atualizarRitmoDiario(e.target.value);
    });

    document.querySelectorAll('.ritmo-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        atualizarRitmoDiario(chip.dataset.ritmo);
        mostrarToast(`Ritmo ajustado para ${estado.ritmoDiario} tópicos/dia!`);
      });
    });

    // Filtro rápido de prazo
    $('#filtro-prazo-bar').addEventListener('click', (e) => {
      const pill = e.target.closest('.prazo-pill');
      if (!pill) return;
      estado.filtroPrazo = pill.dataset.prazo;
      renderizar();
    });

    // Aplicar e limpar Filtro IA
    $('#btn-confirmar-ia').addEventListener('click', () => {
      const texto = $('#input-texto-ia').value;
      const itens = interpretarRespostaIA(texto);
      if (!itens) {
        mostrarToast('Não encontrei nenhum bloco JSON ou número de processo válido no texto colado.');
        return;
      }

      estado.triagemIA = {
        atualizadoEm: new Date().toISOString(),
        itens
      };
      // Se já estiver na Ordem Inteligente, mantém nela (agora enriquecida com a IA!)
      if (estado.ordemCampo !== 'inteligente') {
        estado.ordemCampo = 'ia';
      }
      estado.ordemDirecao = 'asc';
      salvarLocal();
      fecharModais();
      renderizar();

      const totalEncontrados = Object.keys(itens).length;
      const correspondentes = estado.processos.filter(
        (p) => Boolean(itens[p.numero] || itens[extrairNumeroCNJ(p.numero)])
      ).length;

      mostrarToast(`Filtro IA aplicado! ${correspondentes} de ${totalEncontrados} proc. classificados (também integrado à Ordem Inteligente).`);
    });

    $('#btn-limpar-ia').addEventListener('click', () => {
      if (!temTriagemIA()) {
        fecharModais();
        return;
      }
      if (!confirm('Remover a classificação do Filtro IA salva?')) return;
      estado.triagemIA = { atualizadoEm: null, itens: {} };
      if (estado.ordemCampo === 'ia') {
        estado.ordemCampo = 'inteligente';
        estado.ordemDirecao = 'asc';
      }
      salvarLocal();
      fecharModais();
      renderizar();
      mostrarToast('Filtro IA removido.');
    });

    // Busca
    $('#campo-busca').addEventListener('input', (e) => {
      estado.filtroTexto = e.target.value;
      renderizar();
    });

    // Interações na lista lateral (Checkbox, Clique no Número para Copiar, Lixeira e Seleção)
    $('#lista-lateral').addEventListener('change', (e) => {
      const check = e.target.closest('.proc-check');
      if (!check) return;
      alternarConcluido(check.dataset.checkNumero, check.checked);
    });

    $('#lista-lateral').addEventListener('click', (e) => {
      if (e.target.closest('.proc-check')) return;

      const btnNum = e.target.closest('.proc-item-num-btn');
      if (btnNum) {
        e.stopPropagation();
        const numero = btnNum.dataset.copiarNum;
        copiarTexto(numero, `Número ${numero} copiado!`);
        btnNum.classList.add('copiado');
        setTimeout(() => btnNum.classList.remove('copiado'), 900);
        return;
      }

      const btnExcluir = e.target.closest('.btn-excluir-proc');
      if (btnExcluir) {
        e.stopPropagation();
        excluirProcessoManual(btnExcluir.dataset.excluirNumero);
        return;
      }

      const card = e.target.closest('.proc-item');
      if (!card) return;
      estado.processoSelecionado = card.dataset.numero;
      estado.filtroNatureza = 'todas';
      estado.todosTopicosAbertos = true;
      renderizar();
      $('#painel-detalhe').scrollTop = 0;
    });

    $('#lista-lateral').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('.proc-check, .btn-excluir-proc, .proc-item-num-btn')) return;
      const card = e.target.closest('.proc-item');
      if (!card) return;
      e.preventDefault();
      estado.processoSelecionado = card.dataset.numero;
      estado.filtroNatureza = 'todas';
      estado.todosTopicosAbertos = true;
      renderizar();
      $('#painel-detalhe').scrollTop = 0;
    });

    // Interações no Painel Direito
    $('#painel-detalhe').addEventListener('click', (e) => {
      const btnCopiar = e.target.closest('.btn-copiar-num');
      if (btnCopiar) {
        copiarTexto(btnCopiar.dataset.numero, `Processo ${btnCopiar.dataset.numero} copiado!`);
        return;
      }

      const btnMostrarLista = e.target.closest('#btn-detalhe-mostrar-lista');
      if (btnMostrarLista) {
        estado.sidebarRecolhida = false;
        renderizar();
        return;
      }

      const pill = e.target.closest('.pill');
      if (pill) {
        estado.filtroNatureza = pill.dataset.natureza;
        renderizarDetalhe(obterProcessosFiltradosEOrdenados());
        return;
      }

      const btnToggleTodos = e.target.closest('#btn-toggle-todos-topicos');
      if (btnToggleTodos) {
        estado.todosTopicosAbertos = !estado.todosTopicosAbertos;
        renderizarDetalhe(obterProcessosFiltradosEOrdenados());
        return;
      }

      const headBtn = e.target.closest('.topico-head-btn');
      if (headBtn) {
        const card = headBtn.closest('.topico-card');
        const aberto = card.classList.toggle('aberto');
        headBtn.setAttribute('aria-expanded', String(aberto));
      }
    });

    // Dropzone
    const dropzone = $('#dropzone');
    const inputArquivo = $('#input-arquivo');

    dropzone.addEventListener('click', () => inputArquivo.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputArquivo.click();
      }
    });
    inputArquivo.addEventListener('change', (e) => {
      lerArquivo(e.target.files[0]);
      inputArquivo.value = '';
    });

    ['dragenter', 'dragover'].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
      lerArquivo(e.dataTransfer?.files?.[0]);
    });

    // Ações do Modal Triagem IA
    $('#btn-ia-copiar-tudo').addEventListener('click', () => {
      copiarTexto(
        gerarTextoCompletoParaIA(),
        'Prompt + dados (com prazos) copiados! Cole na IA externa e traga o bloco JSON para o Filtro IA.'
      );
    });

    $('#btn-ia-baixar-json').addEventListener('click', () => {
      const dados = gerarDadosOtimizadosParaIA();
      const blob = new Blob([JSON.stringify({ processos: dados }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `triagem-ia-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      mostrarToast('JSON otimizado para IA baixado!');
    });

    // Limpar tudo
    $('#btn-limpar-dados').addEventListener('click', () => {
      if (!confirm('Deseja apagar todos os processos, prazos, concluídos e Filtro IA salvos neste navegador?')) return;
      estado.processos = [];
      estado.atualizadoEm = null;
      estado.triagemIA = { atualizadoEm: null, itens: {} };
      estado.concluidos = {};
      estado.processoSelecionado = null;
      estado.filtroPrazo = 'todos';
      estado.ordemCampo = 'inteligente';
      estado.ordemDirecao = 'asc';
      localStorage.removeItem(STORAGE_KEY);
      fecharModais();
      renderizar();
      mostrarToast('Todos os dados locais foram removidos.');
    });
  }

  // Inicialização
  inicializarTooltips();
  carregarLocal();
  registrarEventos();
  renderizar();
})();
