#!/usr/bin/env node
/* Gera os diagramas SVG de docs/fluxos/img a partir de especificacoes declarativas.
 * Sem dependencias externas — roda com o Node do projeto:
 *   node docs/fluxos/gerar-diagramas.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'img');
fs.mkdirSync(OUT, { recursive: true });

const FONT = 'font-family="Verdana, Arial, Helvetica, sans-serif"';

const C = {
  bg: '#f4f6f8',
  ink: '#1c2733',
  muted: '#5b6b7b',
  edge: '#5b6b7b',
  stepFill: '#ffffff',
  stepEdge: '#2f5d8a',
  stepTitle: '#2f5d8a',
  okFill: '#eef6ee',
  okEdge: '#2e7d46',
  okTitle: '#2e7d46',
  warnFill: '#fdf6e3',
  warnEdge: '#8a6d1a',
  warnTitle: '#8a6d1a',
  errFill: '#fdeeee',
  errEdge: '#a83232',
  errTitle: '#a83232',
  noteFill: '#eef2f7',
  noteEdge: '#5b6b7b',
  noteTitle: '#3d4c5c',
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
  for (const line of String(text ?? '').split('\n')) {
    if (line.length <= maxChars) { out.push(line); continue; }
    const words = line.split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxChars && cur) { out.push(cur.trim()); cur = w; }
      else cur += ' ' + w;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

function node(x, y, w, h, title, body, opts = {}) {
  const { fill = C.stepFill, stroke = C.stepEdge, titleFill = C.stepTitle, radius = 8, maxChars = 26, seq = null } = opts;
  const titleLines = wrap(title, maxChars);
  const bodyLines = wrap(body ?? '', maxChars + 6);
  const th = titleLines.length * 16;
  const bh = bodyLines.length * 14;
  const boxH = Math.max(h, 14 + th + (bodyLines.length ? 8 + bh : 0) + 12);
  const cx = x + w / 2;
  let s = `<g>\n<rect x="${x}" y="${y}" width="${w}" height="${boxH}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>\n`;
  s += `<path d="M ${x + radius} ${y} H ${x + w - radius} Q ${x + w} ${y} ${x + w} ${y + radius} V ${y + 14 + th} H ${x} V ${y + radius} Q ${x} ${y} ${x + radius} ${y} Z" fill="${titleFill}"/>\n`;
  if (seq !== null && seq !== undefined) {
    s += `<circle cx="${x + 16}" cy="${y + 15}" r="10" fill="#ffffff" opacity="0.92"/>\n`;
    s += `<text x="${x + 16}" y="${y + 19}" text-anchor="middle" font-size="11" font-weight="bold" fill="${titleFill}" ${FONT}>${esc(String(seq))}</text>\n`;
  }
  titleLines.forEach((t, i) => {
    s += `<text x="${cx + (seq !== null && seq !== undefined ? 8 : 0)}" y="${y + 21 + i * 16}" text-anchor="middle" font-size="12" font-weight="bold" fill="#ffffff" ${FONT}>${esc(t)}</text>\n`;
  });
  const by = y + 14 + th + 14;
  bodyLines.forEach((t, i) => {
    s += `<text x="${cx}" y="${by + i * 14}" text-anchor="middle" font-size="11" fill="${C.ink}" ${FONT}>${esc(t)}</text>\n`;
  });
  s += '</g>\n';
  return { svg: s, h: boxH };
}

function diamond(cx, cy, w, h, text, opts = {}) {
  const { fill = C.warnFill, stroke = C.warnEdge, maxChars = 22 } = opts;
  const lines = wrap(text, maxChars);
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  let s = `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>\n`;
  const startY = cy - ((lines.length - 1) * 14) / 2 + 4;
  lines.forEach((t, i) => {
    s += `<text x="${cx}" y="${startY + i * 14}" text-anchor="middle" font-size="11" font-weight="bold" fill="${C.ink}" ${FONT}>${esc(t)}</text>\n`;
  });
  return s;
}

function edge(x1, y1, x2, y2, label) {
  let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.edge}" stroke-width="1.6"/>\n`;
  s += `<polygon points="${x2},${y2} ${x2 - 8},${y2 - 4} ${x2 - 8},${y2 + 4}" fill="${C.edge}"/>\n`;
  if (label) {
    const mx = (x1 + x2) / 2 + 6;
    const my = (y1 + y2) / 2 - 6;
    s += `<rect x="${mx - 3}" y="${my - 12}" width="${String(label).length * 6.6 + 10}" height="16" rx="3" fill="#ffffff" stroke="${C.edge}" stroke-width="0.8"/>\n`;
    s += `<text x="${mx + 2}" y="${my}" font-size="10.5" fill="${C.ink}" ${FONT}>${esc(label)}</text>\n`;
  }
  return s;
}

function grid(W, H, step = 40) {
  let s = `<g stroke="#dfe5ea" stroke-width="0.7">\n`;
  for (let x = step; x < W; x += step) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>\n`;
  for (let y = step; y < H; y += step) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>\n`;
  s += '</g>\n';
  return s;
}

function legend(items, x, y) {
  let s = `<g ${FONT}>\n<rect x="${x}" y="${y}" width="330" height="${20 + items.length * 18}" rx="6" fill="#ffffff" stroke="${C.edge}" stroke-width="1"/>\n`;
  s += `<text x="${x + 10}" y="${y + 17}" font-size="11" font-weight="bold" fill="${C.ink}">Legenda</text>\n`;
  items.forEach(([fill, stroke, label], i) => {
    const iy = y + 26 + i * 18;
    s += `<rect x="${x + 10}" y="${iy}" width="22" height="11" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>\n`;
    s += `<text x="${x + 38}" y="${iy + 10}" font-size="10.5" fill="${C.ink}">${esc(label)}</text>\n`;
  });
  s += '</g>\n';
  return s;
}

function doc(title, subtitle, width, height, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">\n<title>${esc(title)}</title>\n<rect x="0" y="0" width="${width}" height="${height}" rx="10" fill="${C.bg}"/>\n${grid(width, height)}\n<text x="24" y="34" font-size="18" font-weight="bold" fill="${C.ink}" ${FONT}>${esc(title)}</text>\n<text x="24" y="54" font-size="11.5" fill="${C.muted}" ${FONT}>${esc(subtitle)}</text>\n${body}</svg>\n`;
}

const P = (fill, edge, title) => ({ fill, stroke: edge, titleFill: title ?? edge });

const diagrams = {
  'wizard-fluxo.svg': () => {
    const W = 1160; const H = 700;
    const steps = [
      ['Clinica', 'Titular, contatos, CNPJ opcional\nvendedor + tipo de processo\ncabecalho/rodape do laudo', P(C.stepFill, C.stepEdge)],
      ['Usuarios', 'Nome, documento, e-mail\ntipo: examinador/solicitante\nrecepcao + assinatura PNG', P(C.stepFill, C.stepEdge)],
      ['Exames', 'PDF do laudo OU titulos\n"a - b" (min. 2) OU\nmodelo padrao do sistema', P(C.stepFill, C.stepEdge)],
      ['Equipamentos', 'Tipo, marca, modelo\nserie opcional\n(vazio vira S/N)', P(C.stepFill, C.stepEdge)],
      ['Confirmacoes', '3 aceites LGPD obrigatorios\nrequisitos do PC + leitura\nautomatica como indicio', P(C.warnFill, C.warnEdge)],
    ];
    const bw = 196; const gap = (W - 48 - steps.length * bw) / (steps.length - 1);
    let body = '';
    const ys = 110;
    steps.forEach(([t, b, pal], i) => {
      const x = 24 + i * (bw + gap);
      body += node(x, ys, bw, 168, t, b, { ...pal, maxChars: 21, seq: i }).svg;
      if (i > 0) {
        const px = 24 + (i - 1) * (bw + gap) + bw;
        body = edge(px, ys + 84, x, ys + 84, i === steps.length - 1 ? 'envia' : 'proximo') + body;
      }
    });
    body += node(24, 340, W - 48, 130, 'Validacao por etapa (cliente)',
      'Cada passo valida so os proprios campos (trigger). No envio, o handleSubmit revalida tudo; erros de outro passo geram banner cross-step + navegacao automatica (irParaPassoComErro). Rascunho em localStorage (sem arquivos).',
      { ...P('#ffffff', C.noteEdge, C.noteTitle), maxChars: 118 }).svg;
    body += node(24, 496, W - 48, 130, 'Persistencia (servidor: submeterFormulario)',
      'Normaliza FormData, confere vendedor/tipo e aceites, grava Clinica + Medico/Exame/Dispositivo com status PENDENTE e arquivos em data/uploads/<slug>-<ts>/. Em seguida revalida /admin: a submissao aparece no painel.',
      { ...P(C.okFill, C.okEdge), maxChars: 118 }).svg;
    body += legend([[C.stepFill, C.stepEdge, 'etapa do wizard'], [C.warnFill, C.warnEdge, 'etapa com aceites obrigatorios'], [C.okFill, C.okEdge, 'persistencia / sucesso']], W - 354, H - 118);
    return doc('Fluxo do wizard de cadastro (5 etapas)', 'app/formulario/page.tsx + lib/validacoes.ts + actions/submeter-formulario.ts', W, H, body);
  },

  'aprovacao-jira.svg': () => {
    const W = 1160; const H = 760;
    let body = '';
    body += node(380, 80, 400, 96, 'Revisao no painel admin', 'Lista em /admin (filtro PENDENTE)\nAbre /admin/submissao/[id]', { ...P('#ffffff', C.stepEdge), seq: 1 }).svg;
    body += edge(580, 190, 580, 218);
    body += diamond(580, 272, 380, 108, 'Aprovar ou rejeitar?');
    body += edge(390, 272, 210, 272, 'rejeita');
    body += edge(770, 272, 950, 272, 'aprova');
    body += node(70, 310, 280, 140, 'REJEITADA', 'Motivo obrigatorio\nAuditoria REJEITAR\nFim (sem Jira)', { ...P(C.errFill, C.errEdge), seq: 2 }).svg;
    body += node(810, 310, 280, 170, 'APROVADA (fail-open)', 'Grava status + reviewedAt\njiraSyncStatus = PENDENTE\nTenta criarCardJira()', { ...P(C.okFill, C.okEdge), seq: 2 }).svg;
    body += edge(950, 480, 950, 508);
    body += diamond(950, 562, 320, 108, 'Jira criou o card?');
    body += node(740, 636, 200, 76, 'SINCRONIZADO', 'Guarda jiraIssueKey', { ...P(C.okFill, C.okEdge), seq: 3 }).svg;
    body += node(960, 636, 200, 76, 'ERRO (retry)', 'Aprovacao mantida\nsincronizarJira() depois', { ...P(C.warnFill, C.warnEdge), seq: 3 }).svg;
    body += `<line x1="830" y1="562" x2="840" y2="562" stroke="${C.edge}" stroke-width="1.6"/>\n<polygon points="840,562 832,558 832,566" fill="${C.edge}"/>\n<text x="788" y="555" font-size="10.5" fill="${C.ink}" ${FONT}>sim</text>\n`;
    body += `<line x1="1070" y1="562" x2="1060" y2="562" stroke="${C.edge}" stroke-width="1.6"/>\n<polygon points="1060,562 1068,558 1068,566" fill="${C.edge}"/>\n<text x="1076" y="555" font-size="10.5" fill="${C.ink}" ${FONT}>nao</text>\n`;
    body += node(70, 480, 560, 200, 'Conteudo do card Jira', 'Resumo: [Tipo] Clinica aprovada: <nome> - descricao ADF (clinica, confirmacoes, medicos, exames, equipamentos) - anexos: logo, assinaturas, laudos + dados-cliente.json - labels: base + vendedor-<slug> + tipo-<slug>', { ...P('#ffffff', C.noteEdge, C.noteTitle), maxChars: 66 }).svg;
    body += legend([[C.okFill, C.okEdge, 'aprovado / sincronizado'], [C.warnFill, C.warnEdge, 'decisao / pendente-retry'], [C.errFill, C.errEdge, 'rejeitado / erro']], 70, H - 108);
    return doc('Aprovacao da submissao e integracao Jira (fail-open)', 'actions/submissoes.ts (aprovarSubmissao, sincronizarJira) + lib/jira.ts', W, H, body);
  },

  'validacao-exames.svg': () => {
    const W = 1160; const H = 720;
    let body = '';
    body += node(430, 80, 300, 96, 'Para cada exame', 'Nome obrigatorio\nEscolher 1 dos 3 caminhos', { ...P('#ffffff', C.stepEdge), seq: 1 }).svg;
    body += edge(580, 190, 580, 218);
    body += diamond(580, 272, 400, 108, 'PDF OU titulos OU padrao?');
    body += node(40, 360, 330, 190, 'Caminho A - PDF', 'temLaudo = true\nlaudo instanceof File\nMIME application/pdf + nome .pdf\n+ magic bytes %PDF-\nCabecalho/logo NAO servem', { ...P('#ffffff', C.stepEdge), seq: 'A' }).svg;
    body += node(415, 360, 330, 190, 'Caminho B - Titulos', 'temTopicos = true\n"Indicacao - Esofago - ..."\nMinimo 2 titulos\nseparados por " - "', { ...P(C.okFill, C.okEdge), seq: 'B' }).svg;
    body += node(790, 360, 330, 190, 'Caminho C - Padrao', 'usarModeloPadrao = true\nTexto livre unico do sistema\nNAO combina com PDF\nnem com titulos', { ...P(C.warnFill, C.warnEdge), seq: 'C' }).svg;
    body += `<line x1="390" y1="272" x2="205" y2="360" stroke="${C.edge}" stroke-width="1.6"/>\n<polygon points="205,360 213,355 214,365" fill="${C.edge}"/>\n`;
    body += `<line x1="580" y1="326" x2="580" y2="360" stroke="${C.edge}" stroke-width="1.6"/>\n<polygon points="580,360 572,352 588,352" fill="${C.edge}"/>\n`;
    body += `<line x1="770" y1="272" x2="955" y2="360" stroke="${C.edge}" stroke-width="1.6"/>\n<polygon points="955,360 946,356 947,366" fill="${C.edge}"/>\n`;
    body += node(24, 580, W - 48, 96, 'Regra de ouro (cliente + servidor)',
      'Nenhum caminho: erro "selecione o PDF, os titulos ou o modelo padrao". Padrao + PDF/titulos: erro de exclusividade. O servidor revalida tudo (FormData chega como string).',
      { ...P(C.errFill, C.errEdge), maxChars: 128 }).svg;
    body += legend([[C.stepFill, C.stepEdge, 'caminho PDF'], [C.okFill, C.okEdge, 'caminho titulos'], [C.warnFill, C.warnEdge, 'caminho padrao'], [C.errFill, C.errEdge, 'violacao da regra']], W - 354, H - 118);
    return doc('Regras de validacao dos exames (3 caminhos exclusivos)', 'lib/validacoes.ts (schemaExame) + actions/submeter-formulario.ts', W, H, body);
  },

  'regras-negocio.svg': () => {
    const W = 1160; const H = 760;
    let body = '';
    const cards = [
      ['CPF x CNPJ', 'Sem CNPJ valido: CPF com 11\ndigitos (zeros = nao informado).\nCom CNPJ: CPF opcional.', P('#ffffff', C.stepEdge), 'R1'],
      ['PJ sem Nome Fantasia', 'Busca de CNPJ falhou? Cliente\npreenche manual — nunca\ntrava sem mensagem.', P(C.warnFill, C.warnEdge), 'R2'],
      ['Vendedor / Processo', 'Selects via /api/opcoes-cadastro.\n"Outros" exige nome livre.\nServidor confere pertinencia.', P(C.okFill, C.okEdge), 'R3'],
      ['Usuarios unicos', 'Uma pessoa = um cadastro.\nNomes iguais (normalizados)\nsao rejeitados com erro.', P(C.errFill, C.errEdge), 'R4'],
      ['Uploads', 'Arquivo ate 10 MB (cliente +\nservidor). Submissao ate 35 MB\n(bodySizeLimit 35mb).', P('#ffffff', C.stepEdge), 'R5'],
      ['Confirmacoes LGPD', '3 aceites obrigatorios.\npcInfo e indicio automatico,\nnao prova — vai no JSON.', P(C.okFill, C.okEdge), 'R6'],
    ];
    cards.forEach(([t, b, pal, seq], i) => {
      const x = 24 + (i % 3) * 376;
      const y = 90 + Math.floor(i / 3) * 250;
      body += node(x, y, 352, 210, t, b, { ...pal, seq }).svg;
    });
    body += node(24, 610, W - 48, 96, 'Auditoria total (AuditLog)',
      'LOGIN - CRIAR - APROVAR - REJEITAR - EXCLUIR - RESTAURAR com userId, IP e detalhes JSON. Tabela imutavel (sem edicao/exclusao pela UI). Nada sensivel vai para o git (.env, *.db, uploads ignorados).',
      { ...P('#ffffff', C.noteEdge, C.noteTitle), maxChars: 132 }).svg;
    return doc('Regras de negocio (validacoes que mais geram duvida)', 'lib/validacoes.ts + lib/listas.ts + lib/limites.ts + lib/audit.ts', W, H, body);
  },

  'arquitetura-dados.svg': () => {
    const W = 1160; const H = 740;
    let body = '';
    body += node(24, 90, 360, 230, 'Next.js 16 App Router', 'Client: wizard (/formulario),\nlogin, admin (useActionState)\nServer: Actions + API routes\nAuth: Better Auth (sessao)', { ...P('#ffffff', C.stepEdge), seq: 1 }).svg;
    body += node(400, 90, 360, 230, 'SQLite + Prisma v7', 'Clinica 1-N Medico /\nExame / Dispositivo\nUser / Session / Account\nAuditLog (imutavel)', { ...P(C.okFill, C.okEdge), seq: 2 }).svg;
    body += node(776, 90, 360, 230, 'Jira Cloud (jira.js)', 'createIssue + anexos\nfail-open na aprovacao\nretry via sincronizarJira()\nlive test gated (opt-in)', { ...P(C.warnFill, C.warnEdge), seq: 3 }).svg;
    body += edge(384, 200, 400, 200);
    body += edge(760, 200, 776, 200, 'aprova');
    body += node(24, 360, 548, 160, 'Arquivos (LGPD)', 'data/uploads/<slug>-<ts>/{logo,assinaturas,laudos} - data/branding (override) vs public/branding (padrao)\nServidos por /api/uploads e /api/branding (sessao + anti path-traversal)', { ...P('#ffffff', C.noteEdge, C.noteTitle), maxChars: 66 }).svg;
    body += node(588, 360, 548, 160, 'Deploy e CI', 'Docker multi-stage (node:24-alpine + better-sqlite3)\nbitbucket-pipelines.yml: test (lint/build/Vitest/Playwright) e docker (push)\nVolumes: uploads, sqlite-data, branding - backup.sh/restore.sh (30 dias)', { ...P('#ffffff', C.noteEdge, C.noteTitle), maxChars: 66 }).svg;
    body += node(24, 550, W - 48, 110, 'Portas e limites',
      'Dev :3000 - Producao (compose) :3100 para :3000 - Upload: 10 MB/arquivo e 35 MB/submissao - Branding: PNG/JPEG/WebP ate 5 MB por slot.',
      { ...P('#ffffff', C.stepEdge), maxChars: 128 }).svg;
    body += legend([[C.stepFill, C.stepEdge, 'aplicacao / infra'], [C.okFill, C.okEdge, 'dados persistidos'], [C.warnFill, C.warnEdge, 'integracao externa']], W - 354, H - 66);
    return doc('Arquitetura e dados (visao de deploy)', 'docs/dev/ARQUITETURA.md + docker-compose.yml + bitbucket-pipelines.yml', W, H, body);
  },

  'telas-estados.svg': () => {
    const W = 1160; const H = 720;
    let body = '';
    body += node(24, 90, 360, 210, '/formulario (publica)', 'Stepper em 5 etapas\nValidacao por passo\nBanner cross-step\nRascunho local', { ...P('#ffffff', C.stepEdge), seq: 1 }).svg;
    body += edge(384, 195, 435, 195, 'envia');
    body += node(435, 90, 290, 210, 'Sucesso', 'Tela de confirmacao\n"Cadastro enviado!"\nAguarda contato do time', { ...P(C.okFill, C.okEdge), seq: 2 }).svg;
    body += node(776, 90, 360, 210, '/login e /admin', 'Better Auth (email + senha)\nLayout protege /admin\nCookie better-auth.session_token', { ...P(C.warnFill, C.warnEdge), seq: 3 }).svg;
    body += node(24, 350, 548, 150, '/admin (lista)', 'Filtra por status: PENDENTE\nAPROVADA - REJEITADA\nConta medicos / exames /\nequipamentos por clinica', { ...P('#ffffff', C.stepEdge), seq: 4 }).svg;
    body += node(588, 350, 548, 150, '/admin/submissao/[id]', 'Detalhe completo\nAprovar (Jira fail-open)\nRejeitar (motivo)\nTentar Jira novamente', { ...P('#ffffff', C.stepEdge), seq: 5 }).svg;
    body += node(24, 530, 360, 120, '/admin/usuarios', 'Criar / excluir admins\nBloqueia auto-exclusao\ne exclusao do ultimo admin', { ...P('#ffffff', C.noteEdge, C.noteTitle), seq: 6 }).svg;
    body += node(400, 530, 360, 120, '/admin/branding', 'Upload de logo / fundo / icone\nRestaurar slot ou tudo\nVigencia imediata (mtime)', { ...P('#ffffff', C.noteEdge, C.noteTitle), seq: 7 }).svg;
    body += node(776, 530, 360, 120, '/admin/auditoria', 'Quem fez o que e quando\nFiltro por acao / data\nLimite de 50 + IP', { ...P('#ffffff', C.noteEdge, C.noteTitle), seq: 8 }).svg;
    return doc('Mapa de telas e estados (publico x admin)', 'app/*/page.tsx + app/admin/layout.tsx', W, H, body);
  },
};

for (const [file, render] of Object.entries(diagrams)) {
  fs.writeFileSync(path.join(OUT, file), render(), 'utf8');
  console.log('gerado:', file);
}
