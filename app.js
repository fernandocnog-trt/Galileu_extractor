(() => {
  'use strict';

  const STORAGE_KEY = 'galileu_painel_topicos_v1';

  // Estado da aplicação
  let estado = {
    atualizadoEm: null,
    processos: [],
    filtroTexto: '',
    filtroNatureza: 'todas',
    exibirAlegacao: true
  };

  // =========================================================================
  // 1. SCRIPT EXTRATOR (Copiado para o usuário executar no Console do Galileu)
  // =========================================================================
  function scriptExtratorGalileu() {
    (async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const limpar = (txt) => String(txt || '').replace(/\s+/g, ' ').trim();

      // Barra flutuante de progresso no Galileu
      const ui = document.createElement('div');
      ui.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:999999;background:#4a154b;color:#fff;padding:12px 16px;border-radius:10px;font-family:sans-serif;font-size:13px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.3);max-width:380px;line-height:1.4;';
      ui.textContent = '⏳ Iniciando extração do Galileu...';
      document.body.appendChild(ui);

      function statusUI(msg, cor = '#4a154b') {
        ui.style.background = cor;
        ui.textContent = msg;
      }

      // Extrai tópicos do JSON embutido em <script> (usado quando o HTML vem via fetch sem rodar JS)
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

            const buscar = (no) => {
              if (!no || typeof no !== 'object' || visitados.has(no)) return;
              visitados.add(no);
              if (Array.isArray(no)) {
                no.forEach(buscar);
                return;
              }
              const titulo = typeof no.titulo === 'string' ? limpar(no.titulo) : '';
              const pareceTopico =
                titulo &&
                !no.orgao &&
                (no.resumo || no.questao || no.sintese || no.natureza || no.autor || no.alegacao || no.lados);

              if (pareceTopico && !['RELATÓRIO', 'DISPOSITIVO'].includes(titulo.toUpperCase())) {
                const alegacao =
                  lerTexto(no.alegacao) ||
                  lerTexto(no.autor) ||
                  lerTexto(no.lados?.autor) ||
                  lerTexto(no.discussao?.autor) ||
                  '';

                encontrados.push({
                  ordem: String(no.ordem || no.num || encontrados.length + 1),
                  natureza: limpar(no.natureza || no.nat || 'Mérito'),
                  titulo,
                  questao: limpar(no.resumo || no.questao || no.sintese || no.pergunta || ''),
                  alegacao,
                  origem: lerOrigem(no)
                });
                return;
              }
              Object.values(no).forEach(buscar);
            };
            buscar(data);
          } catch {}
        }
        return encontrados;
      }

      // Extrai número do processo e tópicos da tela de direcionamento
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
          const questao = limpar(li.querySelector('.top-resumo')?.textContent);
          const sel = li.querySelector('select.sel-nat');
          const optSel = sel?.querySelector('option[selected]') || sel?.selectedOptions?.[0];
          const natureza = limpar(optSel?.textContent || sel?.value || 'Mérito');
          const origem = limpar(li.querySelector('.selo-link')?.textContent);
          const alegacao = limpar(
            li.querySelector('.parte.autor .parte-resumo, [data-lado-txt$="|autor"]')?.textContent
          );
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

      // Monta o mesmo payload que o clique em "span.gerar-minuta" usa no Galileu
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

      // MODO 1: Rodando diretamente dentro de uma minuta (/minuta/direcionamento/...)
      if (location.pathname.includes('/minuta/direcionamento')) {
        const item = extrairDeDirecionamento(document, location.href);
        const payload = {
          versao: 1,
          geradoEm: new Date().toISOString(),
          origem: 'direcionamento',
          processos: [item]
        };
        const nome = baixarJson(payload, `-${item.numero.slice(0, 7)}`);
        statusUI(`✅ Extraído! ${item.topicos.length} tópico(s) salvos em ${nome}`, '#166534');
        setTimeout(() => ui.remove(), 6000);
        return;
      }

      // MODO 2: Rodando na lista de Pendências (/pendencias)
      if (!location.pathname.includes('/pendencias')) {
        statusUI('⚠️ Abra a tela de Pendências ou uma Minuta no Galileu antes de rodar.', '#92400e');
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
          `⚠️ Nenhum processo "aguardando direcionamento" (ícone de placa) encontrado nesta lista. (${totalGravadasOuOutras} minutas já gravadas ou sem análise).`,
          '#92400e'
        );
        setTimeout(() => ui.remove(), 9000);
        return;
      }

      const parser = new DOMParser();
      const extraidos = [];

      for (let i = 0; i < prontosParaDirecionar.length; i++) {
        const item = prontosParaDirecionar[i];
        statusUI(`⏳ Buscando tópicos (${i + 1}/${prontosParaDirecionar.length}): ${item.numero}`);

        try {
          // 1. Consulta o ID de direcionamento do jeito oficial do Galileu (sem gerar IA nova)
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

          if (resp.status === 'assumir') continue; // Processo em uso por outro servidor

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

          // 2. Baixa a tela de direcionamento e extrai somente os tópicos e resumos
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
        versao: 1,
        geradoEm: new Date().toISOString(),
        origem: 'pendencias',
        processos: extraidos
      };

      const nome = baixarJson(payloadFinal);
      statusUI(
        `✅ Pronto! ${extraidos.length} de ${prontosParaDirecionar.length} processo(s) com tópicos salvos em ${nome}. (${totalGravadasOuOutras} minutas gravadas ignoradas)`,
        '#166534'
      );
      setTimeout(() => ui.remove(), 9000);
    })();
  }

  function obterTextoScriptExtrator() {
    return `(${scriptExtratorGalileu.toString()})();`;
  }

  // =========================================================================
  // 2. UTILITÁRIOS E PERSISTÊNCIA LOCAL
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

  function classeNatureza(nat) {
    const n = String(nat || '').toLowerCase();
    if (n.includes('preliminar')) return 'tag-preliminar';
    if (n.includes('prejudicial')) return 'tag-prejudicial';
    return 'tag-merito';
  }

  // =========================================================================
  // 3. IMPORTAÇÃO E MESCLAGEM DE JSON
  // =========================================================================
  function processarJsonImportado(conteudoTexto) {
    let json;
    try {
      json = JSON.parse(conteudoTexto);
    } catch {
      mostrarToast('❌ Arquivo inválido: não é um JSON válido.');
      return;
    }

    const novos = Array.isArray(json) ? json : json.processos;
    if (!Array.isArray(novos)) {
      mostrarToast('❌ Formato não reconhecido. Use o JSON gerado pelo Script Extrator.');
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
    fecharModal();
    renderizar();
    mostrarToast(`✅ ${novos.length} processo(s) importado(s) com sucesso!`);
  }

  function lerArquivo(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => processarJsonImportado(e.target.result);
    reader.readAsText(file, 'utf-8');
  }

  // =========================================================================
  // 4. RENDERIZAÇÃO DA INTERFACE
  // =========================================================================
  function normalizarBusca(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function renderizar() {
    $('#status-atualizacao').textContent = formatarData(estado.atualizadoEm);

    const temDados = estado.processos.length > 0;
    $('#empty-state').classList.toggle('hidden', temDados);
    $('#toolbar').classList.toggle('hidden', !temDados);

    const container = $('#lista-processos');
    if (!temDados) {
      container.innerHTML = '';
      return;
    }

    const termo = normalizarBusca(estado.filtroTexto.trim());
    const natFiltro = estado.filtroNatureza;

    let totalTopicosVisiveis = 0;

    const filtrados = estado.processos
      .map((proc) => {
        const numeroMatch = termo && normalizarBusca(proc.numero).includes(termo);
        const topicos = (proc.topicos || []).filter((t) => {
          const bateNat =
            natFiltro === 'todas' ||
            normalizarBusca(t.natureza).includes(normalizarBusca(natFiltro));
          if (!bateNat) return false;
          if (!termo || numeroMatch) return true;
          const textoTopico = normalizarBusca(`${t.titulo} ${t.questao} ${t.alegacao} ${t.origem}`);
          return textoTopico.includes(termo);
        });
        return { ...proc, topicosFiltrados: topicos };
      })
      .filter((proc) => {
        if (!termo && natFiltro === 'todas') return true;
        return proc.topicosFiltrados.length > 0;
      });

    filtrados.forEach((p) => (totalTopicosVisiveis += p.topicosFiltrados.length));

    $('#resumo-contagem').textContent =
      `Exibindo ${filtrados.length} de ${estado.processos.length} processo(s) · ${totalTopicosVisiveis} tópico(s)`;

    if (filtrados.length === 0) {
      container.innerHTML = `
        <div class="empty-card">
          <p style="margin:0;color:var(--text-subtle);">Nenhum processo ou tópico encontrado para esse filtro.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtrados
      .map((proc) => {
        const topicosHtml = proc.topicosFiltrados.length
          ? `<ul class="topicos-lista">${proc.topicosFiltrados
              .map((t) => {
                const alegacaoHtml =
                  estado.exibirAlegacao && t.alegacao
                    ? `<div class="topico-alegacao"><strong>Resumo da alegação</strong>${escapeHtml(t.alegacao)}</div>`
                    : '';
                return `
                  <li class="topico-item">
                    <div class="topico-meta-row">
                      <span class="tag-natureza ${classeNatureza(t.natureza)}">${escapeHtml(t.natureza || 'Mérito')}</span>
                      ${t.origem ? `<span class="tag-origem">· ${escapeHtml(t.origem)}</span>` : ''}
                    </div>
                    <h3 class="topico-titulo">${t.ordem ? `${escapeHtml(t.ordem)}. ` : ''}${escapeHtml(t.titulo)}</h3>
                    ${t.questao ? `<p class="topico-questao">${escapeHtml(t.questao)}</p>` : ''}
                    ${alegacaoHtml}
                  </li>
                `;
              })
              .join('')}</ul>`
          : `<p class="sem-topicos">Nenhum tópico extraído para este processo.</p>`;

        const linkGalileu = proc.urlDirecionamento
          ? `<a class="btn-mini" href="${escapeHtml(proc.urlDirecionamento)}" target="_blank" rel="noopener">Abrir no Galileu ↗</a>`
          : '';

        return `
          <article class="processo-card">
            <header class="processo-head">
              <div class="processo-id-group">
                ${proc.classe ? `<span class="badge-classe">${escapeHtml(proc.classe)}</span>` : ''}
                <span class="processo-numero">${escapeHtml(proc.numero)}</span>
                <button type="button" class="btn-mini btn-copiar-num" data-numero="${escapeHtml(proc.numero)}">Copiar nº</button>
                ${linkGalileu}
              </div>
              <div class="processo-meta">
                <span>${proc.topicosFiltrados.length} tópico(s)</span>
              </div>
            </header>
            ${topicosHtml}
          </article>
        `;
      })
      .join('');
  }

  // =========================================================================
  // 5. MODAL E EVENTOS
  // =========================================================================
  function abrirModal() {
    $('#modal-atualizar').classList.remove('hidden');
  }

  function fecharModal() {
    $('#modal-atualizar').classList.add('hidden');
  }

  function carregarExemplo() {
    const exemplo = {
      versao: 1,
      geradoEm: new Date().toISOString(),
      processos: [
        {
          numero: '0000001-00.2025.5.23.0000',
          classe: 'ROT',
          idProcessoGalileu: '',
          urlDirecionamento: '',
          topicos: [
            {
              ordem: '1',
              natureza: 'Preliminar',
              titulo: 'NÃO CONHECIMENTO DO RECURSO POR AUSÊNCIA DE DIALETICIDADE',
              questao: 'Se o recurso ordinário da reclamada impugna especificamente os fundamentos da sentença quanto aos honorários periciais.',
              alegacao: 'A parte recorrida sustenta que a recorrente repetiu argumentos genéricos sem atacar os fundamentos da sentença, em afronta à Súmula 422, I, do TST.',
              origem: 'Contrarrazões · p. 3'
            },
            {
              ordem: '2',
              natureza: 'Mérito',
              titulo: 'ADICIONAL DE INSALUBRIDADE. INEXISTÊNCIA DE DIFERENÇAS',
              questao: 'Se existem diferenças de adicional de insalubridade e reflexos em favor do reclamante no período contratual controvertido.',
              alegacao: 'A recorrente alega que forneceu EPIs adequados e comprovados nos autos, capazes de neutralizar eventual agente insalubre apurado em perícia.',
              origem: 'Recurso Ordinário · p. 2'
            }
          ]
        }
      ]
    };
    estado.processos = exemplo.processos;
    estado.atualizadoEm = exemplo.geradoEm;
    renderizar();
    mostrarToast('👀 Exemplo carregado (não sobrescreve seu backup até você importar um JSON).');
  }

  function registrarEventos() {
    const acaoCopiarScript = () =>
      copiarTexto(obterTextoScriptExtrator(), '📋 Script Extrator copiado! Agora cole no Console (F12) do Galileu.');

    $('#btn-copiar-rapido').addEventListener('click', acaoCopiarScript);
    $('#btn-empty-copiar').addEventListener('click', acaoCopiarScript);
    $('#btn-modal-copiar').addEventListener('click', acaoCopiarScript);

    $('#btn-abrir-modal').addEventListener('click', abrirModal);
    $('#btn-empty-importar').addEventListener('click', abrirModal);
    $('#btn-fechar-modal').addEventListener('click', fecharModal);
    $('#btn-carregar-exemplo').addEventListener('click', carregarExemplo);

    $('#modal-atualizar').addEventListener('click', (e) => {
      if (e.target.id === 'modal-atualizar') fecharModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fecharModal();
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
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      lerArquivo(file);
    });

    // Busca e filtros
    $('#campo-busca').addEventListener('input', (e) => {
      estado.filtroTexto = e.target.value;
      renderizar();
    });

    document.querySelectorAll('.pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        estado.filtroNatureza = btn.dataset.natureza;
        renderizar();
      });
    });

    $('#toggle-alegacao').addEventListener('change', (e) => {
      estado.exibirAlegacao = e.target.checked;
      renderizar();
    });

    // Copiar número do processo
    $('#lista-processos').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-copiar-num');
      if (btn) {
        copiarTexto(btn.dataset.numero, `📋 Processo ${btn.dataset.numero} copiado!`);
      }
    });

    // Exportar backup / Limpar
    $('#btn-exportar-backup').addEventListener('click', () => {
      if (!estado.processos.length) {
        mostrarToast('Não há dados para exportar.');
        return;
      }
      const blob = new Blob(
        [JSON.stringify({ versao: 1, geradoEm: estado.atualizadoEm, processos: estado.processos }, null, 2)],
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
      localStorage.removeItem(STORAGE_KEY);
      fecharModal();
      renderizar();
      mostrarToast('🗑️ Dados locais removidos.');
    });
  }

  // Inicialização
  carregarLocal();
  registrarEventos();
  renderizar();
})();