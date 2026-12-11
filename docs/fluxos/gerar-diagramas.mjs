#!/usr/bin/env node
/* Gera os diagramas SVG de docs/fluxos/img.
 * Sem dependencias externas — roda com o Node do projeto:
 *   node docs/fluxos/gerar-diagramas.mjs
 *
 * Padrao visual:
 * - Moldura fina, fundo branco, sem sombras e sem grade de fundo.
 * - Tipografia unica (Verdana/Arial/Helvetica) em 3 niveis:
 *   titulo da figura 22px, subtitulo 12.5px, corpo 13px, legenda 11.5px.
 * - Caixas com faixa de titulo, numeracao de sequencia, losangos para
 *   decisoes e setas ortogonais com ponta triangular discreta.
 * - Cores com contraste AA sobre o fundo de cada faixa/caixa.
 * - Rodape LEGENDA e etiqueta FIG NN para referencia cruzada nos .md.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'img');
fs.mkdirSync(OUT, { recursive: true });

const FONT = 'font-family="Verdana, Arial, Helvetica, sans-serif"';
const W = 1200;
const M = 36;
const CW = W - 2 * M;

const C = {
  ink: '#17222e',
  muted: '#5a6b7c',
  edge: '#4d5d6e',
  rule: '#c9d2dc',
  blue: '#245a8f',
  blueBg: '#f2f7fc',
  green: '#2e7d46',
  greenBg: '#eef6ee',
  amber: '#8a6d1a',
  amberBg: '#fdf6e1',
  red: '#b02a2a',
  redBg: '#fdeeee',
  slate: '#46586a',
  slateBg: '#eef2f6',
};

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrap(text, maxChars) {
  const out = [];
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.replace(/\s+$/u, '');
    if (line.length <= maxChars) { out.push(line); continue; }
    const words = line.split(/\s+/u);
    let cur = '';
    let idx = 0;
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (next.length > maxChars && cur) {
        const rest = words.slice(idx).join(' ');
        if (rest.length <= Math.round(maxChars * 0.55)) { out.push(next); cur = ''; break; }
        out.push(cur);
        cur = w;
      } else {
        cur = next;
      }
      idx += 1;
    }
    if (cur) out.push(cur);
  }
  return out;
}

function defs() {
  return `<defs>\n<marker id="arr" viewBox="0 0 10 10" refX="8.2" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.edge}"/></marker>\n</defs>\n`;
}

/* Mede a caixa a partir do texto real, sem altura minima arbitraria. */
function measure(title, body, maxChars) {
  const tL = wrap(title, maxChars + 8);
  const bL = wrap(body ?? '', maxChars);
  return { tL, bL, barH: 18 + tL.length * 19, bodyH: bL.length === 0 ? 0 : 14 + bL.length * 19 + 14 };
}

function node(x, y, w, title, body, opts = {}) {
  const maxChars = opts.maxChars ?? Math.max(18, Math.floor((w - 36) / 7));
  const { tL, bL, barH, bodyH } = measure(title, body, maxChars);
  const boxH = barH + bodyH;
  const cx = x + (w / 2);
  const fill = opts.fill ?? '#ffffff';
  const stroke = opts.stroke ?? C.blue;
  const titleFill = opts.titleFill ?? stroke;
  let s = `<g>\n<rect x="${x}" y="${y}" width="${w}" height="${boxH}" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>\n`;
  s += `<path d="M ${x + 9} ${y} H ${x + w - 9} Q ${x + w} ${y} ${x + w} ${y + 9} V ${y + barH} H ${x} V ${y + 9} Q ${x} ${y} ${x + 9} ${y} Z" fill="${titleFill}"/>\n`;
  if (opts.seq !== undefined && opts.seq !== null) {
    const cy = y + (barH / 2);
    s += `<circle cx="${x + 20}" cy="${cy}" r="11" fill="#ffffff"/>\n`;
    s += `<text x="${x + 20}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="bold" fill="${titleFill}" ${FONT}>${esc(String(opts.seq))}</text>\n`;
    tL.forEach((t, i) => {
      s += `<text x="${cx + 10}" y="${y + 26 + i * 19}" text-anchor="middle" font-size="13.5" font-weight="bold" fill="#ffffff" ${FONT}>${esc(t)}</text>\n`;
    });
  } else {
    tL.forEach((t, i) => {
      s += `<text x="${cx}" y="${y + 26 + i * 19}" text-anchor="middle" font-size="13.5" font-weight="bold" fill="#ffffff" ${FONT}>${esc(t)}</text>\n`;
    });
  }
  bL.forEach((t, i) => {
    s += `<text x="${x + 18}" y="${y + barH + 14 + 13 + i * 19}" font-size="13" fill="${C.ink}" ${FONT}>${esc(t)}</text>\n`;
  });
  s += '</g>\n';
  return { svg: s, h: boxH };
}

function diamond(cx, cy, w, h, text, opts = {}) {
  const fill = opts.fill ?? C.amberBg;
  const stroke = opts.stroke ?? C.amber;
  const lines = wrap(text, opts.maxChars ?? 24);
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  let s = `<g><polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>\n`;
  const startY = cy - ((lines.length - 1) * 19) / 2 + 4.5;
  lines.forEach((t, i) => {
    s += `<text x="${cx}" y="${startY + i * 19}" text-anchor="middle" font-size="13" font-weight="bold" fill="${C.ink}" ${FONT}>${esc(t)}</text>\n`;
  });
  s += '</g>\n';
  return s;
}

function pill(cx, cy, label) {
  const w = Math.ceil(label.length * 7 + 20);
  return `<g ${FONT}><rect x="${cx - w / 2}" y="${cy - 10}" width="${w}" height="20" rx="10" fill="#ffffff" stroke="${C.edge}" stroke-width="1"/>\n<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-size="11.5" fill="${C.ink}">${esc(label)}</text></g>\n`;
}

function edge(x1, y1, x2, y2, label, lx, ly) {
  let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.edge}" stroke-width="1.8" marker-end="url(#arr)"/>\n`;
  if (label) {
    const horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
    s += pill(lx ?? (x1 + x2) / 2, ly ?? (y1 + y2) / 2 + (horiz ? -16 : 0), label);
  }
  return s;
}

function elbow(pts, label, lx, ly) {
  const str = pts.map(([x, y]) => `${x},${y}`).join(' ');
  let s = `<polyline points="${str}" fill="none" stroke="${C.edge}" stroke-width="1.8" marker-end="url(#arr)"/>\n`;
  if (label) s += pill(lx, ly, label);
  return s;
}

function bus(x1, x2, y, targets) {
  let s = `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.edge}" stroke-width="1.8"/>\n`;
  for (const tx of targets) {
    s += `<line x1="${tx}" y1="${y}" x2="${tx}" y2="${y + 18}" stroke="${C.edge}" stroke-width="1.8" marker-end="url(#arr)"/>\n`;
  }
  return s;
}

/* Legenda compacta em linha unica com rolagem horizontal automática por itens. */
function legendLayout(items, maxW) {
  let s = '';
  let rowH = 0;
  const rows = [];
  let cur = [];
  let cx = 0;
  for (const [fill, stroke, label] of items) {
    const wi = 26 + 10 + Math.ceil(label.length * 6.4) + 28;
    if (cx + wi > maxW && cur.length > 0) { rows.push(cur); cur = []; cx = 0; }
    cur.push([fill, stroke, label, wi]);
    cx += wi;
  }
  if (cur.length > 0) rows.push(cur);
  rows.forEach((row, r) => {
    const y = r * 26;
    let x = 0;
    for (const [fill, stroke, label] of row) {
      s += `<rect x="${x}" y="${y}" width="26" height="13" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="1.3"/>\n`;
      s += `<text x="${x + 36}" y="${y + 11.5}" font-size="11.5" fill="${C.ink}" ${FONT}>${esc(label)}</text>\n`;
      x += 26 + 10 + Math.ceil(label.length * 6.4) + 28;
    }
    rowH = y + 18;
  });
  return { svg: s, h: rows.length === 0 ? 0 : rowH };
}

function assemble(fig, figName, title, subtitle, content, legendItems, bottom) {
  const lg = legendLayout(legendItems, CW - 130);
  const fy = bottom + 26;
  const innerTop = fy + 24;
  const H = innerTop + Math.max(lg.h, 18) + 44;
  let s = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">\n<title>${esc(title)}</title>\n${defs()}`;
  s += `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="#ffffff" stroke="${C.rule}" stroke-width="1.4"/>\n`;
  s += `<text x="${M}" y="44" font-size="22" font-weight="bold" fill="${C.ink}" ${FONT}>${esc(title)}</text>\n`;
  s += `<text x="${W - M}" y="44" text-anchor="end" font-size="11.5" fill="${C.muted}" ${FONT}>FIG <tspan font-weight="bold">${esc(fig)}</tspan></text>\n`;
  s += `<text x="${M}" y="66" font-size="12.5" fill="${C.muted}" ${FONT}>${esc(subtitle)}</text>\n`;
  s += `<text x="${W - M}" y="66" text-anchor="end" font-size="11.5" fill="${C.muted}" ${FONT}>${esc(figName)}</text>\n`;
  s += `<line x1="${M}" y1="84" x2="${W - M}" y2="84" stroke="${C.rule}" stroke-width="1"/>\n`;
  s += content;
  s += `<line x1="${M}" y1="${fy}" x2="${W - M}" y2="${fy}" stroke="${C.rule}" stroke-width="1"/>\n`;
  s += `<text x="${M}" y="${innerTop + 12}" font-size="11.5" font-weight="bold" letter-spacing="1.5" fill="${C.muted}" ${FONT}>LEGENDA</text>\n`;
  s += `<g transform="translate(${M + 96},${innerTop})">\n${lg.svg}</g>\n`;
  s += `</svg>\n`;
  return s;
}

const P = (fill, edge, title) => ({ fill, stroke: edge, titleFill: title ?? edge });

const diagrams = {
  'wizard-fluxo.svg': () => {
    const steps = [
      ['Clínica', 'Titular, contatos e CNPJ\nVendedor + tipo de processo\nCabeçalho/rodapé do laudo', P('#ffffff', C.blue)],
      ['Usuários', 'Nome, documento e e-mail\nExaminador, solicitante\nou recepção (+ assinatura)', P('#ffffff', C.blue)],
      ['Exames', 'PDF do laudo OU títulos\n"a - b" (mínimo 2 títulos)\nOU modelo padrão', P('#ffffff', C.blue)],
      ['Equipamentos', 'Tipo, marca e modelo\nNúmero de série opcional\n(vazio vira S/N)', P('#ffffff', C.blue)],
      ['Confirmações', '3 aceites LGPD obrigatórios\nRequisitos do PC + leitura\nautomática como indício', P(C.amberBg, C.amber)],
    ];
    const bw = 200;
    const gap = (CW - steps.length * bw) / (steps.length - 1);
    let body = '';
    const ys = 106;
    const tops = [];
    steps.forEach(([t, b, pal], i) => {
      const x = M + i * (bw + gap);
      const n = node(x, ys, bw, t, b, { ...pal, maxChars: 25, seq: String(i) });
      body += n.svg;
      tops.push(n.h);
      if (i > 0) {
        const px = M + (i - 1) * (bw + gap) + bw;
        body += `<line x1="${px}" y1="${ys + 52}" x2="${x}" y2="${ys + 52}" stroke="${C.edge}" stroke-width="1.8" marker-end="url(#arr)"/>\n`;
      }
    });
    const rowBottom = ys + Math.max(...tops);
    body += `<text x="${W / 2}" y="${rowBottom + 26}" text-anchor="middle" font-size="12" font-style="italic" fill="${C.muted}" ${FONT}>avanço sequencial por etapa — a última etapa envia o formulário</text>\n`;
    const y2 = rowBottom + 46;
    body += node(M, y2, CW, 'Validação por etapa (cliente)',
      'Cada passo valida só os próprios campos (trigger). No envio, o handleSubmit revalida tudo: '
      + 'erros de outro passo geram banner cross-step com navegação automática (irParaPassoComErro). Rascunho em localStorage.',
      { ...P('#ffffff', C.slate), maxChars: 132 }).svg;
    const n3 = node(M, y2 + 108, CW, 'Persistência (servidor: submeterFormulario)',
      'Normaliza o FormData, confere vendedor/tipo e aceites e grava Clínica + Médicos/Exames/Dispositivos (PENDENTE). '
      + 'Arquivos em data/uploads/<slug>-<ts>/. Em seguida revalida /admin: a submissão aparece no painel.',
      { ...P(C.greenBg, C.green), maxChars: 132 });
    body += n3.svg;
    const bottom = y2 + 108 + n3.h;
    const legend = [
      ['#ffffff', C.blue, 'Etapa do wizard'],
      [C.amberBg, C.amber, 'Etapa com aceites obrigatórios'],
      [C.greenBg, C.green, 'Persistência / sucesso'],
    ];
    return assemble('01', 'zsc_formularios', 'Fluxo do wizard de cadastro (5 etapas)',
      'app/formulario/page.tsx · lib/validacoes.ts · actions/submeter-formulario.ts',
      body, legend, bottom);
  },

  'aprovacao-jira.svg': () => {
    let body = '';
    body += node(370, 106, 460, 'Revisão no painel admin',
      'Lista em /admin (filtro PENDENTE) · Abre /admin/submissao/[id]',
      { ...P('#ffffff', C.blue), seq: '1', maxChars: 46 }).svg;
    body += edge(600, 190, 600, 212);
    body += diamond(600, 266, 380, 108, 'Aprovar ou rejeitar?');
    body += elbow([[410, 266], [220, 266], [220, 362]], 'rejeita', 315, 251);
    body += elbow([[790, 266], [978, 266], [978, 362]], 'aprova', 884, 251);
    body += node(70, 362, 300, 'Rejeitada',
      'Motivo obrigatório\nAuditoria REJEITAR\nFim (sem Jira)',
      { ...P(C.redBg, C.red), seq: '2' }).svg;
    body += node(796, 362, 364, 'Aprovada (fail-open)',
      'Grava status + reviewedAt\njiraSyncStatus = PENDENTE\nTenta criarCardJira()',
      { ...P(C.greenBg, C.green), seq: '2' }).svg;
    body += edge(978, 470, 978, 496);
    body += diamond(978, 548, 280, 104, 'Jira criou o card?');
    body += elbow([[842, 548], [814, 548], [814, 630]], 'sim', 814, 587);
    body += elbow([[1114, 548], [1114, 588], [1052, 588], [1052, 630]], 'não', 1114, 567);
    body += node(704, 630, 220, 'Sincronizado',
      'Guarda jiraIssueKey\nFim do fluxo',
      { ...P(C.greenBg, C.green), seq: '3' }).svg;
    body += node(942, 630, 220, 'Erro (retry)',
      'Aprovação mantida\nsincronizarJira() depois',
      { ...P(C.amberBg, C.amber), seq: '3' }).svg;
    const nCard = node(M, 748, CW, 'Conteúdo do card Jira',
      'Resumo [Tipo] + descrição ADF (clínica, confirmações, médicos, exames, equipamentos). '
      + 'Anexos: logo, assinaturas, laudos, dados-cliente.json. Labels: base + vendedor-<slug> + tipo-<slug>.',
      { ...P('#ffffff', C.slate), maxChars: 136 });
    body += nCard.svg;
    const bottom = 748 + nCard.h;
    const legend = [
      [C.greenBg, C.green, 'Aprovado / sincronizado'],
      [C.amberBg, C.amber, 'Decisão / pendente de retry'],
      [C.redBg, C.red, 'Rejeitado / erro'],
      ['#ffffff', C.blue, 'Etapa do processo'],
    ];
    return assemble('02', 'zsc_formularios', 'Aprovação da submissão e integração Jira (fail-open)',
      'actions/submissoes.ts (aprovarSubmissao, sincronizarJira) · lib/jira.ts',
      body, legend, bottom);
  },

  'validacao-exames.svg': () => {
    let body = '';
    const nTop = node(430, 106, 340, 'Para cada exame',
      'Nome obrigatório · Escolher 1 dos 3 caminhos',
      { ...P('#ffffff', C.blue), seq: '1', maxChars: 34 });
    body += nTop.svg;
    const topBottom = 106 + nTop.h;
    body += edge(600, topBottom, 600, topBottom + 24);
    body += diamond(600, topBottom + 78, 430, 108, 'PDF OU títulos OU padrão?');
    body += bus(202, 998, topBottom + 132, [202, 600, 998]);
    body += node(32, topBottom + 150, 340, 'Caminho A · PDF',
      'temLaudo = true\nMIME application/pdf + nome .pdf\nMagic bytes %PDF-\nCabeçalho/logo não servem',
      { ...P('#ffffff', C.blue), seq: 'A' }).svg;
    body += node(430, topBottom + 150, 340, 'Caminho B · Títulos',
      'temTopicos = true\n"Indicação - Esôfago - ..."\nMínimo 2 títulos\nseparados por " - "',
      { ...P(C.greenBg, C.green), seq: 'B' }).svg;
    body += node(828, topBottom + 150, 340, 'Caminho C · Padrão',
      'usarModeloPadrao = true\nTexto livre único do sistema\nNÃO combina com PDF\nnem com títulos',
      { ...P(C.amberBg, C.amber), seq: 'C' }).svg;
    const rowBottom = topBottom + 150 + 152;
    const nRule = node(M, rowBottom + 26, CW, 'Regra de ouro (cliente + servidor)',
      'Nenhum caminho: erro "selecione o PDF, os títulos ou o modelo padrão". '
      + 'Padrão + PDF/títulos: erro de exclusividade. O servidor revalida tudo (FormData chega como string).',
      { ...P(C.redBg, C.red), maxChars: 136 });
    body += nRule.svg;
    const bottom = rowBottom + 26 + nRule.h;
    const legend = [
      ['#ffffff', C.blue, 'Caminho PDF'],
      [C.greenBg, C.green, 'Caminho títulos'],
      [C.amberBg, C.amber, 'Caminho padrão'],
      [C.redBg, C.red, 'Violação da regra'],
    ];
    return assemble('03', 'zsc_formularios', 'Regras de validação dos exames (3 caminhos exclusivos)',
      'lib/validacoes.ts (schemaExame) · actions/submeter-formulario.ts',
      body, legend, bottom);
  },

  'regras-negocio.svg': () => {
    let body = '';
    const cards = [
      ['CPF × CNPJ', 'Sem CNPJ válido: CPF com 11 dígitos\n(zeros = não informado)\nCom CNPJ: CPF opcional.', P('#ffffff', C.blue), '1'],
      ['PJ sem Nome Fantasia', 'Busca de CNPJ falhou? O cliente\npreenche manualmente —\nnunca trava sem mensagem.', P(C.amberBg, C.amber), '2'],
      ['Vendedor / Processo', 'Selects via /api/opcoes-cadastro\n"Outros" exige nome livre\nServidor confere pertinência.', P(C.greenBg, C.green), '3'],
      ['Usuários únicos', 'Uma pessoa = um cadastro\nNomes iguais (normalizados)\nsão rejeitados com erro.', P(C.redBg, C.red), '4'],
      ['Uploads', 'Arquivo até 10 MB (cliente +\nservidor) · Submissão até 35 MB\n(bodySizeLimit 35mb).', P('#ffffff', C.blue), '5'],
      ['Confirmações LGPD', '3 aceites obrigatórios\npcInfo é indício automático,\nnão prova — vai no JSON.', P(C.greenBg, C.green), '6'],
    ];
    cards.forEach(([t, b, pal, seq], i) => {
      const x = M + (i % 3) * 376;
      const y = 106 + Math.floor(i / 3) * 228;
      body += node(x, y, 360, t, b, { ...pal, seq }).svg;
    });
    const nAudit = node(M, 596, CW, 'Auditoria total (AuditLog)',
      'LOGIN · CRIAR · APROVAR · REJEITAR · EXCLUIR · RESTAURAR — com userId, IP e detalhes JSON. '
      + 'Tabela imutável (sem edição/exclusão pela UI). Nada sensível vai para o git (.env, *.db, uploads).',
      { ...P('#ffffff', C.slate), maxChars: 136 });
    body += nAudit.svg;
    const bottom = 596 + nAudit.h;
    const legend = [
      ['#ffffff', C.blue, 'Validação'],
      [C.amberBg, C.amber, 'Atenção'],
      [C.greenBg, C.green, 'Conformidade'],
      [C.redBg, C.red, 'Bloqueio'],
    ];
    return assemble('04', 'zsc_formularios', 'Regras de negócio (validações que mais geram dúvida)',
      'lib/validacoes.ts · lib/listas.ts · lib/limites.ts · lib/audit.ts',
      body, legend, bottom);
  },

  'arquitetura-dados.svg': () => {
    let body = '';
    body += node(32, 106, 360, 'Next.js 16 (App Router)',
      'Client: wizard, login, admin\n(useActionState)\nServer: actions + API routes\nAuth: Better Auth (sessão)',
      { ...P(C.blueBg, C.blue), seq: '1' }).svg;
    body += node(420, 106, 360, 'SQLite + Prisma v7',
      'Clinica 1—N Medico /\nExame / Dispositivo\nUser / Session / Account\nAuditLog (imutável)',
      { ...P(C.greenBg, C.green), seq: '2' }).svg;
    body += node(808, 106, 360, 'Jira Cloud (jira.js)',
      'createIssue + anexos\nfail-open na aprovação\nretry via sincronizarJira()\nlive test com opt-in',
      { ...P(C.amberBg, C.amber), seq: '3' }).svg;
    body += edge(392, 168, 420, 168);
    body += edge(780, 168, 808, 168);
    body += node(32, 258, 552, 'Arquivos (LGPD)',
      'data/uploads/<slug>-<ts>/{logo, assinaturas, laudos}\nServidos por /api/uploads e /api/branding\n(sessão + anti path-traversal)',
      { ...P('#ffffff', C.slate) }).svg;
    body += node(616, 258, 552, 'Deploy e CI',
      'Docker multi-stage (node:24-alpine + better-sqlite3)\nPipeline: test + docker (push)\nVolumes: uploads, sqlite-data, branding · backup 30 dias',
      { ...P('#ffffff', C.slate) }).svg;
    const nPorts = node(M, 402, CW, 'Portas e limites',
      'Dev :3000 · produção (compose) :3100 → :3000. '
      + 'Upload: 10 MB/arquivo e 35 MB/submissão · branding PNG/JPEG/WebP até 5 MB/slot.',
      { ...P('#ffffff', C.blue), maxChars: 136 });
    body += nPorts.svg;
    const bottom = 402 + nPorts.h;
    const legend = [
      [C.blueBg, C.blue, 'Aplicação'],
      [C.greenBg, C.green, 'Dados persistidos'],
      [C.amberBg, C.amber, 'Integração externa'],
      ['#ffffff', C.slate, 'Infra e arquivos'],
    ];
    return assemble('05', 'zsc_formularios', 'Arquitetura e dados (visão de deploy)',
      'docs/dev/ARQUITETURA.md · docker-compose.yml · bitbucket-pipelines.yml',
      body, legend, bottom);
  },

  'telas-estados.svg': () => {
    let body = '';
    body += node(32, 106, 360, '/formulario (pública)',
      'Stepper em 5 etapas\nValidação por passo\nBanner cross-step\nRascunho local',
      { ...P('#ffffff', C.blue), seq: '1' }).svg;
    body += edge(392, 166, 455, 166, 'envia');
    body += node(455, 106, 290, 'Sucesso',
      'Tela de confirmação\n"Cadastro enviado!"\nAguarda contato do time',
      { ...P(C.greenBg, C.green), seq: '2' }).svg;
    body += node(808, 106, 360, '/login e /admin',
      'Better Auth (email + senha)\nLayout protege /admin\nCookie better-auth.session_token',
      { ...P(C.amberBg, C.amber), seq: '3' }).svg;
    body += node(32, 252, 552, '/admin (lista)',
      'Filtro por status: PENDENTE,\nAPROVADA, REJEITADA\nConta médicos / exames /\nequipamentos por clínica',
      { ...P(C.blueBg, C.blue), seq: '4' }).svg;
    body += node(616, 252, 552, '/admin/submissao/[id]',
      'Detalhe completo\nAprovar (Jira fail-open)\nRejeitar (motivo)\nTentar Jira novamente',
      { ...P(C.blueBg, C.blue), seq: '5' }).svg;
    body += node(32, 402, 360, '/admin/usuarios',
      'Criar / excluir admins\nBloqueia auto-exclusão\ne exclusão do último admin',
      { ...P('#ffffff', C.slate), seq: '6' }).svg;
    body += node(420, 402, 360, '/admin/branding',
      'Upload de logo / fundo / ícone\nRestaurar slot ou tudo\nVigência imediata (mtime)',
      { ...P('#ffffff', C.slate), seq: '7' }).svg;
    body += node(808, 402, 360, '/admin/auditoria',
      'Quem fez o quê e quando\nFiltro por ação / data\nLimite de 50 + IP',
      { ...P('#ffffff', C.slate), seq: '8' }).svg;
    const legend = [
      ['#ffffff', C.blue, 'Rota pública'],
      [C.greenBg, C.green, 'Sucesso'],
      [C.amberBg, C.amber, 'Área admin (sessão)'],
      ['#ffffff', C.slate, 'Gestão e auditoria'],
    ];
    return assemble('06', 'zsc_formularios', 'Mapa de telas e estados (público × admin)',
      'app/*/page.tsx · app/admin/layout.tsx',
      body, legend, 514);
  },
};

for (const [file, render] of Object.entries(diagrams)) {
  fs.writeFileSync(path.join(OUT, file), render(), 'utf8');
  console.log('gerado:', file);
}
