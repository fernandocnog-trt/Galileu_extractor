(() => {
  'use strict';

  const STORAGE_KEY = 'galileu_painel_topicos_v1';

  const PROMPT_TRIAGEM_PADRAO = `Atue como um Assessor Jurídico Sênior especializado em Direito do Trabalho (2º Grau / TRT - Recursos Ordinários).

Vou fornecer abaixo uma lista estruturada de processos trabalhistas com seus respectivos tópicos recursais e resumos das alegações.

Sua tarefa é analisar os temas de cada processo e RANQUEÁ-LOS estritamente do MAIS SIMPLES (mais rápido de analisar e minutar) para o MAIS COMPLEXO (maior carga probatória ou controvérsia jurídica).

Critérios jurídicos para a classificação:
1. MAIS SIMPLES (Baixa complexidade): matérias predominantemente de direito ou jurisprudência pacificada/Súmulas/Temas (ex.: justiça gratuita, honorários advocatícios ou periciais, correção monetária/ADC 58, preliminares formais evidentes como dialeticidade/deserção, reflexos padronizados) e menor volume de tópicos controvertidos.
2. INTERMEDIÁRIOS (Média complexidade): mistura de temas de direito com análise pontual de prova documental ou poucos tópicos fáticos delimitados.
3. MAIS COMPLEXOS (Alta complexidade): temas com alta densidade fático-probatória (ex.: insalubridade/periculosidade com impugnação de laudo, doença ocupacional/acidente de trabalho, horas extras/cartões de ponto/prova oral, assédio moral, vínculo empregatício, grupo econômico, recurso adesivo extenso ou múltiplos recursos).

Formato obrigatório da resposta:
- Apresente uma lista numerada de 1 (mais simples) até o último (mais complexo).
- Para cada processo, informe:
  • Posição | Nº do Processo | Complexidade (Baixa / Média / Alta) | Qtd. de tópicos
  • Justificativa curta (2 a 3 linhas): explique objetivamente o porquê da classificação com base nos temas encontrados.
- Ao final, destaque em 1 bloco curto quais processos formam o "Lote Rápido" ideal para começar o expediente.`;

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
    sidebar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>`
  };

  // Estado da aplicação
  let estado = {
    atualizadoEm: null,
    processos: [],
    processoSelecionado: null,
    filtroTexto: '',
    filtroNatureza: 'todas',
    ordemCampo: 'topicos', // 'topicos' | 'numero'
    ordemDirecao: 'asc',   // 'asc' | 'desc'
    sidebarRecolhida: false,
    todosTopicosAbertos: true
  };

  // =========================================================================
  // 1. SCRIPT EXTRATOR (Executado pelo usuário no Console do Galileu)
  // =========================================================================
  function scriptExtratorGalileu() {
    (async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const limpar = (txt) => String(txt || '').replace(/\s+/g, ' ').trim();

      const ui = document.createElement('div');
      ui.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:999999;background:#4a154b;color:#fff;padding:12px 16px;border-radius:10px;font-family:sans-serif;font-size:13px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.3);max-width:380px;line-height:1.4;';
      ui.textContent = 'Extraindo dados do Galileu...';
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

      // Extrai tópicos do JSON embutido em <script> (sem duplicar questão/alegação e preservando seção)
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

                // Evita duplicação quando resumo curto e alegação vêm do mesmo campo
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

      // MODO 1: Minuta aberta (/minuta/direcionamento/...)
      if (location.pathname.includes('/minuta/direcionamento')) {
        const item = extrairDeDirecionamento(document, location.href);
        const payload = {
          versao: 2,
          geradoEm: new Date().toISOString(),
          origem: 'direcionamento',
          processos: [item]
        };
        const nome = baixarJson(payload, `-${item.numero.slice(0, 7)}`);
        statusUI(`Concluído! ${item.topicos.length} tópico(s) salvos em ${nome}`, '#166534');
        setTimeout(() => ui.remove(), 6000);
        return;
      }

      // MODO 2: Lista de Pendências (/pendencias)
      if (!location.pathname.includes('/pendencias')) {
        statusUI('Abra a tela de Pendências ou uma Minuta no Galileu antes de executar.', '#92400e');
        setTimeout(() => ui.remove(), 6000);
        return;
      }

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
          prontosParaDirecionar.push({
            btnMinuta,
            numero: limpar(tr.querySelector('[data-name="nr_processo"]')?.textContent),
            classe: limpar(tr.querySelector('[data-name="classe"]')?.textContent)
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
        versao: 2,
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
  // 2. UTILITÁRIOS E PERSISTÊNCIA
  // =========================================================================
  const $ = (sel) => document.querySelector(sel);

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
  function mostrarToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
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

  function salvarLocal() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        atualizadoEm: estado.atualizadoEm,
        processos: estado.processos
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
    } catch {}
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
  // 3. FILTRAGEM E ORDENAÇÃO
  // =========================================================================
  function obterProcessosFiltradosEOrdenados() {
    const termo = normalizarBusca(estado.filtroTexto);

    const lista = estado.processos
      .map((proc) => {
        const topicosNorm = (proc.topicos || []).map((t) => ({
          ...t,
          naturezaNormalizada: inferirNaturezaExibicao(t)
        }));

        const numeroMatch = termo && normalizarBusca(proc.numero).includes(termo);
        const topicosBusca = !termo || numeroMatch
          ? topicosNorm
          : topicosNorm.filter((t) =>
              normalizarBusca(`${t.titulo} ${t.questao} ${t.alegacao} ${t.origem}`).includes(termo)
            );

        return {
          ...proc,
          topicosNorm,
          topicosBusca,
          qtdTotal: topicosNorm.length
        };
      })
      .filter((proc) => !termo || proc.topicosBusca.length > 0);

    const dir = estado.ordemDirecao === 'asc' ? 1 : -1;
    lista.sort((a, b) => {
      if (estado.ordemCampo === 'topicos') {
        if (a.qtdTotal !== b.qtdTotal) return (a.qtdTotal - b.qtdTotal) * dir;
        return String(a.numero).localeCompare(String(b.numero));
      }
      return String(a.numero).localeCompare(String(b.numero)) * dir;
    });

    return lista;
  }

  // =========================================================================
  // 4. OTIMIZAÇÃO PARA IA EXTERNA
  // =========================================================================
  function gerarDadosOtimizadosParaIA() {
    return obterProcessosFiltradosEOrdenados().map((p) => ({
      processo: p.classe ? `${p.classe} ${p.numero}` : p.numero,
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
        return `PROCESSO: ${p.processo} (${p.qtd_topicos} tópico(s))\n${linhasTopicos}`;
      })
      .join('\n\n');

    return `${promptBase}\n\n--- DADOS DOS PROCESSOS ---\n\n${blocos}`;
  }

  // =========================================================================
  // 5. RENDERIZAÇÃO (DOIS PAINÉIS)
  // =========================================================================
  function atualizarControlesOrdenacao() {
    const btnTop = $('#btn-sort-topicos');
    const btnNum = $('#btn-sort-numero');

    const topAtivo = estado.ordemCampo === 'topicos';
    btnTop.classList.toggle('active', topAtivo);
    btnNum.classList.toggle('active', !topAtivo);

    const setaAtual = estado.ordemDirecao === 'asc' ? SVG.arrowUp : SVG.arrowDown;
    btnTop.querySelector('.sort-arrow').innerHTML = topAtivo ? setaAtual : SVG.arrowNeutral;
    btnNum.querySelector('.sort-arrow').innerHTML = !topAtivo ? setaAtual : SVG.arrowNeutral;

    const legenda = topAtivo
      ? (estado.ordemDirecao === 'asc' ? 'Menos tópicos primeiro' : 'Mais tópicos primeiro')
      : (estado.ordemDirecao === 'asc' ? 'Número crescente' : 'Número decrescente');
    $('#sort-legenda').textContent = legenda;
  }

  function renderizarSidebar(lista) {
    const totalTopicos = lista.reduce((acc, p) => acc + p.qtdTotal, 0);
    $('#contagem-lateral').textContent = `${lista.length} processo(s) · ${totalTopicos} tópico(s)`;

    const ul = $('#lista-lateral');
    if (lista.length === 0) {
      ul.innerHTML = `<li style="padding:18px 12px;font-size:0.84rem;color:var(--text-subtle);text-align:center;">Nenhum processo corresponde à busca.</li>`;
      return;
    }

    ul.innerHTML = lista
      .map((proc) => {
        const ativo = proc.numero === estado.processoSelecionado;
        const qtdPrel = proc.topicosNorm.filter((t) => t.naturezaNormalizada === 'Preliminar').length;
        const qtdPrej = proc.topicosNorm.filter((t) => t.naturezaNormalizada === 'Prejudicial').length;
        const qtdMer = proc.topicosNorm.filter((t) => t.naturezaNormalizada === 'Mérito').length;

        const partes = [];
        if (qtdPrel) partes.push(`${qtdPrel} Prel.`);
        if (qtdPrej) partes.push(`${qtdPrej} Prej.`);
        if (qtdMer) partes.push(`${qtdMer} Mér.`);

        return `
          <li>
            <button type="button" class="proc-item ${ativo ? 'ativo' : ''}" data-numero="${escapeHtml(proc.numero)}" role="option" aria-selected="${ativo}">
              <div class="proc-item-linha1">
                <div class="proc-item-id">
                  ${proc.classe ? `<span class="badge-classe">${escapeHtml(proc.classe)}</span>` : ''}
                  <span class="proc-item-num">${escapeHtml(proc.numero)}</span>
                </div>
              </div>
              <div class="proc-item-linha2">
                <span class="badge-qtd">${proc.qtdTotal} ${proc.qtdTotal === 1 ? 'tópico' : 'tópicos'}</span>
                <span class="mini-breakdown">${escapeHtml(partes.join(' · '))}</span>
              </div>
            </button>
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
          <p style="margin:0;">Selecione um processo na lista ao lado para visualizar os tópicos recursais.</p>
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
      <div class="detalhe-wrap" key="${escapeHtml(proc.numero)}">
        <header class="detalhe-header">
          <div class="detalhe-header-top">
            <div class="detalhe-id-group">
              ${btnExpandirSidebar}
              ${proc.classe ? `<span class="badge-classe">${escapeHtml(proc.classe)}</span>` : ''}
              <span class="detalhe-numero">${escapeHtml(proc.numero)}</span>
            </div>
            <div class="detalhe-acoes">
              <button type="button" class="btn-mini btn-copiar-num" data-numero="${escapeHtml(proc.numero)}">${SVG.copy}<span>Copiar nº</span></button>
              ${linkGalileu}
            </div>
          </div>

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
  // 6. IMPORTAÇÃO, MODAIS E EVENTOS
  // =========================================================================
  function processarJsonImportado(conteudoTexto) {
    let json;
    try {
      json = JSON.parse(conteudoTexto);
    } catch {
      mostrarToast('Arquivo inválido: não é um JSON válido.');
      return;
    }

    const novos = Array.isArray(json) ? json : json.processos;
    if (!Array.isArray(novos)) {
      mostrarToast('Formato não reconhecido. Use o JSON gerado pelo Script Extrator.');
      return;
    }

    const mesclar = $('#check-mesclar').checked;
    if (mesclar && estado.processos.length > 0) {
      const mapa = new Map(estado.processos.map((p) => [p.numero, p]));
      novos.forEach((p) => {
        if (p && p.numero) mapa.set(p.numero, p);
      });
      estado.processos = Array.from(mapa.values());
    } else {
      estado.processos = novos.filter((p) => p && p.numero);
    }

    estado.atualizadoEm = json.geradoEm || new Date().toISOString();
    salvarLocal();
    fecharModais();
    renderizar();
    mostrarToast(`${novos.length} processo(s) importado(s) com sucesso!`);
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
      `Pronto para enviar ${dados.length} processo(s) e ${totalTopicos} tópico(s) em formato compacto (sem IDs ou links internos).`;
    if (!$('#ia-prompt-texto').value.trim()) {
      $('#ia-prompt-texto').value = PROMPT_TRIAGEM_PADRAO;
    }
    $('#modal-ia').classList.remove('hidden');
  }

  function fecharModais() {
    $('#modal-atualizar').classList.add('hidden');
    $('#modal-ia').classList.add('hidden');
  }

  function carregarExemplo() {
    estado.processos = [
      {
        numero: '0000102-11.2025.5.23.0004',
        classe: 'ROT',
        urlDirecionamento: '',
        topicos: [
          {
            ordem: '1',
            natureza: 'Mérito',
            titulo: 'JUSTIÇA GRATUITA. DECLARAÇÃO DE HIPOSSUFICIÊNCIA',
            questao: 'Se basta a declaração de hipossuficiência para concessão da justiça gratuita ao reclamante.',
            alegacao: 'A reclamada impugna o deferimento da gratuidade de justiça alegando que o reclamante percebia remuneração superior a 40% do teto do RGPS.',
            origem: 'Recurso Ordinário · p. 4'
          },
          {
            ordem: '2',
            natureza: 'Mérito',
            titulo: 'HONORÁRIOS ADVOCATÍCIOS SUCUMBENCIAIS. PERCENTUAL',
            questao: 'Se merece redução o percentual de 15% arbitrado em sentença.',
            alegacao: 'Requer a redução dos honorários sucumbenciais para 5%, invocando a baixa complexidade da causa nos termos do art. 791-A da CLT.',
            origem: 'Recurso Ordinário · p. 7'
          }
        ]
      },
      {
        numero: '0001644-06.2025.5.23.0076',
        classe: 'ROT',
        urlDirecionamento: '',
        topicos: [
          {
            ordem: '1',
            natureza: 'Preliminar',
            titulo: 'NÃO CONHECIMENTO DO RECURSO DA RECLAMADA POR AUSÊNCIA DE DIALETICIDADE',
            questao: 'Se o recurso ordinário da reclamada impugna especificamente os fundamentos da sentença.',
            alegacao: 'O reclamante sustenta que a recorrente repetiu argumentos genéricos sem atacar os fundamentos da sentença, em afronta à Súmula 422, I, do TST.',
            origem: 'Contrarrazões · p. 3'
          },
          {
            ordem: '2',
            natureza: 'Mérito',
            titulo: 'ADICIONAL DE INSALUBRIDADE. LAUDO PERICIAL E EPIs',
            questao: 'Se existem diferenças de adicional de insalubridade no período controvertido.',
            alegacao: 'A recorrente impugna a conclusão pericial alegando fornecimento regular e fiscalização de EPIs aptos a neutralizar o agente insalubre.',
            origem: 'Recurso Ordinário · p. 2'
          },
          {
            ordem: '3',
            natureza: 'Mérito',
            titulo: 'HORAS EXTRAS. VALIDADE DOS CARTÕES DE PONTO E PROVA ORAL',
            questao: 'Se os registros de ponto refletem a real jornada cumprida pelo trabalhador.',
            alegacao: 'Sustenta que os cartões contêm marcações variáveis e que o depoimento da testemunha ouvida a convite do autor apresenta contradições.',
            origem: 'Recurso Ordinário · p. 9'
          },
          {
            ordem: '4',
            natureza: 'Mérito',
            titulo: 'INDENIZAÇÃO POR DANO MORAL. ASSÉDIO E QUANTUM',
            questao: 'Se restou comprovado ato ilícito capaz de ensejar reparação extrapatrimonial.',
            alegacao: 'Alega ausência de prova robusta do alegado tratamento rigoroso excessivo e, subsidiariamente, requer a redução do valor arbitrado.',
            origem: 'Recurso Ordinário · p. 15'
          }
        ]
      }
    ];
    estado.atualizadoEm = new Date().toISOString();
    estado.processoSelecionado = null;
    renderizar();
    mostrarToast('Exemplo carregado! Teste a ordenação por tópicos e o botão Triagem IA.');
  }

  function alternarOrdenacao(campo) {
    if (estado.ordemCampo === campo) {
      estado.ordemDirecao = estado.ordemDirecao === 'asc' ? 'desc' : 'asc';
    } else {
      estado.ordemCampo = campo;
      estado.ordemDirecao = 'asc';
    }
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
    $('#btn-fechar-modal').addEventListener('click', fecharModais);
    $('#btn-fechar-ia').addEventListener('click', fecharModais);
    $('#btn-carregar-exemplo').addEventListener('click', carregarExemplo);

    $('#btn-toggle-sidebar').addEventListener('click', () => {
      estado.sidebarRecolhida = !estado.sidebarRecolhida;
      renderizar();
    });

    [$('#modal-atualizar'), $('#modal-ia')].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) fecharModais();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fecharModais();
    });

    // Ordenação
    $('#btn-sort-topicos').addEventListener('click', () => alternarOrdenacao('topicos'));
    $('#btn-sort-numero').addEventListener('click', () => alternarOrdenacao('numero'));

    // Busca
    $('#campo-busca').addEventListener('input', (e) => {
      estado.filtroTexto = e.target.value;
      renderizar();
    });

    // Seleção de processo na lista lateral
    $('#lista-lateral').addEventListener('click', (e) => {
      const btn = e.target.closest('.proc-item');
      if (!btn) return;
      estado.processoSelecionado = btn.dataset.numero;
      estado.filtroNatureza = 'todas';
      estado.todosTopicosAbertos = true;
      renderizar();
      $('#painel-detalhe').scrollTop = 0;
    });

    // Interações no Painel Direito (delegação)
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

    // Dropzone (com preventDefault garantido no drop)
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
    dropzone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove('dragover');
      lerArquivo(e.dataTransfer?.files?.[0]);
    });

    // Ações do Modal IA
    $('#btn-ia-copiar-tudo').addEventListener('click', () => {
      copiarTexto(
        gerarTextoCompletoParaIA(),
        'Prompt + dados otimizados copiados! Agora é só colar na IA externa.'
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

    // Backup / Limpar
    $('#btn-exportar-backup').addEventListener('click', () => {
      if (!estado.processos.length) {
        mostrarToast('Não há dados para exportar.');
        return;
      }
      const blob = new Blob(
        [JSON.stringify({ versao: 2, geradoEm: estado.atualizadoEm, processos: estado.processos }, null, 2)],
        { type: 'application/json' }
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `backup-galileu-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    });

    $('#btn-limpar-dados').addEventListener('click', () => {
      if (!confirm('Deseja apagar todos os processos salvos neste navegador?')) return;
      estado.processos = [];
      estado.atualizadoEm = null;
      estado.processoSelecionado = null;
      localStorage.removeItem(STORAGE_KEY);
      fecharModais();
      renderizar();
      mostrarToast('Dados locais removidos.');
    });
  }

  // Inicialização
  carregarLocal();
  registrarEventos();
  renderizar();
})();