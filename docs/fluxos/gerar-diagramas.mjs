#!/usr/bin/env node
/* Gera os diagramas SVG de docs/fluxos/img a partir de especificações declarativas.
 * Sem dependências externas — roda com o Node do projeto. */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'img');
fs.mkdirSync(OUT, { recursive: true });

const FONT = 'font-family="Segoe UI, Verdana, Arial, sans-serif"';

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
  const { fill = '#ffffff', stroke = '#1f6feb', titleFill = '#1f6feb', radius = 12, maxChars = 26 } = opts;
  const titleLines = wrap(title, maxChars);
  const bodyLines = wrap(body ?? '', maxChars + 6);
  const th = titleLines.length * 17;
  const bh = bodyLines.length * 14;
  const boxH = Math.max(h, 14 + th + (bodyLines.length ? 8 + bh : 0) + 12);
  const cx = x + w / 2;
  let s = `<g>\n<rect x="${x}" y="${y}" width="${w}" height="${boxH}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>\n`;
  s += `<path d="M ${x + radius} ${y} H ${x + w - radius} Q ${x + w} ${y} ${x + w} ${y + radius} V ${y + 14 + th} H ${x} V ${y + radius} Q ${x} ${y} ${x + radius} ${y} Z" fill="${titleFill}"/>\n`;
  titleLines.forEach((t, i) => {
    s += `<text x="${cx}" y="${y + 22 + i * 17}" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffffff" ${FONT}>${esc(t)}</text>\n`;
  });
  const by = y + 14 + th + 14;
  bodyLines.forEach((t, i) => {
    s += `<text x="${cx}" y="${by + i * 14}" text-anchor="middle" font-size="11" fill="#24292f" ${FONT}>${esc(t)}</text>\n`;
  });
  s += '</g>\n';
  return { svg: s, h: boxH };
}

function diamond(cx, cy, w, h, text, opts = {}) {
  const { fill = '#fff8c5', stroke = '#9a6700', maxChars = 20 } = opts;
  const lines = wrap(text, maxChars);
  const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
  let s = `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>\n`;
  const startY = cy - ((lines.length - 1) * 14) / 2 + 4;
  lines.forEach((t, i) => {
    s += `<text x="${cx}" y="${startY + i * 14}" text-anchor="middle" font-size="11" font-weight="bold" fill="#24292f" ${FONT}>${esc(t)}</text>\n`;
  });
  return s;
}

function edge(x1, y1, x2, y2, label) {
  let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#57606a" stroke-width="2"/>\n`;
  s += `<polygon points="${x2},${y2} ${x2 - 9},${y2 - 4} ${x2 - 9},${y2 + 4}" fill="#57606a"/>\n`;
  if (label) {
    const mx = (x1 + x2) / 2 + 6;
    const my = (y1 + y2) / 2 - 6;
    s += `<text x="${mx}" y="${my}" font-size="11" font-style="italic" fill="#57606a" ${FONT}>${esc(label)}</text>\n`;
  }
  return s;
}

function doc(title, width, height, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">\n<title>${esc(title)}</title>\n<rect x="0" y="0" width="${width}" height="${height}" rx="16" fill="#f6f8fa"/>\n<text x="24" y="38" font-size="20" font-weight="bold" fill="#24292f" ${FONT}>${esc(title)}</text>\n${body}</svg>\n`;
}

const diagrams = {
  'wizard-fluxo.svg': () => {
    const W = 1080; const H = 640;
    const steps = [
      ['0 · Clínica', 'Titular, contatos, CNPJ opcional\nvendedor + tipo de processo\ncabeçalho/rodapé do laudo'],
      ['1 · Usuários', 'Nome, documento, e-mail\ntipo: examinador/solicitante\nrecepção + assinatura PNG'],
      ['2 · Exames', 'PDF do laudo OU títulos\n“a - b” (mín. 2) OU\nmodelo padrão do sistema'],
      ['3 · Equipamentos', 'Tipo, marca, modelo\nsérie opcional\n(vazio vira S/N)'],
      ['4 · Confirmações', '3 aceites LGPD obrigatórios\nrequisitos do PC + leitura\nautomática como indício'],
    ];
    const bw = 176; const gap = (W - 48 - steps.length * bw) / (steps.length - 1);
    let body = '';
    const ys = 110;
    steps.forEach(([t, b], i) => {
      const x = 24 + i * (bw + gap);
      body += node(x, ys, bw, 150, t, b, { maxChars: 21 }).svg;
      if (i > 0) {
        const px = 24 + (i - 1) * (bw + gap) + bw;
        body = edge(px, ys + 75, x, ys + 75, i === steps.length - 1 ? 'envia' : 'próximo') + body;
      }
    });
    body += node(24, 330, W - 48, 120, 'Validação por etapa (cliente) → trigger do passo; no envio, handleSubmit revalida tudo',
      'Erros de outro passo: banner cross-step + auto-navegação (irParaPassoComErro). Rascunho salvo em localStorage (sem arquivos).', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da', maxChars: 110 }).svg;
    body += node(24, 470, W - 48, 120, 'Servidor: submeterFormulario → Prisma (status PENDENTE) → /admin revalida',
      'Arquivos em data/uploads/<slug>-<ts>/<logo|assinaturas|laudos>/. Submissão aparece no painel como PENDENTE.', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37', maxChars: 110 }).svg;
    return doc('Fluxo do wizard de cadastro (5 etapas)', W, H, body);
  },

  'aprovacao-jira.svg': () => {
    const W = 1080; const H = 700;
    let body = '';
    body += node(340, 70, 400, 90, 'Admin abre detalhe', 'Lista em /admin (filtro PENDENTE)\n→ /admin/submissao/[id]', {}).svg;
    body += edge(540, 175, 540, 205);
    body += diamond(540, 260, 360, 110, 'Aprovar ou rejeitar?');
    body += edge(360, 260, 180, 260, 'rejeita');
    body += edge(720, 260, 900, 260, 'aprova');
    body += node(40, 300, 280, 130, 'REJEITADA', 'Motivo obrigatório\nregistra auditoria REJEITAR\nfim (sem Jira)', { fill: '#ffebe9', stroke: '#cf222e', titleFill: '#cf222e' }).svg;
    body += node(760, 300, 280, 150, 'APROVADA (fail-open)', 'Status + reviewedAt\njiraSyncStatus = PENDENTE\ntenta criarCardJira()', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37' }).svg;
    body += edge(900, 450, 900, 480);
    body += diamond(900, 535, 300, 110, 'Jira criou o card?');
    body += node(700, 600, 180, 70, 'SINCRONIZADO', 'Guarda jiraIssueKey', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37' }).svg;
    body += node(900, 600, 180, 70, 'ERRO (retry)', 'Aprovação mantida\nsincronizarJira() depois', { fill: '#fff8c5', stroke: '#9a6700', titleFill: '#9a6700' }).svg;
    body += `<line x1="800" y1="535" x2="790" y2="535" stroke="#57606a" stroke-width="2"/>\n<polygon points="790,535 799,531 799,539" fill="#57606a"/>\n<text x="700" y="528" font-size="11" font-style="italic" fill="#57606a" ${FONT}>sim</text>\n`;
    body += `<line x1="1000" y1="535" x2="990" y2="535" stroke="#57606a" stroke-width="2"/>\n<polygon points="990,535 999,531 999,539" fill="#57606a"/>\n<text x="1005" y="528" font-size="11" font-style="italic" fill="#57606a" ${FONT}>não</text>\n`;
    body += node(40, 470, 440, 140, 'Conteúdo do card Jira', 'Resumo: [Tipo] Clínica aprovada: <nome> · descrição ADF (clínica, confirmações, médicos, exames, equipamentos) · anexos: logo, assinaturas, laudos + dados-cliente.json · labels: base + vendedor-<slug> + tipo-<slug>', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da', maxChars: 60 }).svg;
    return doc('Aprovação da submissão e integração Jira (fail-open)', W, H, body);
  },

  'validacao-exames.svg': () => {
    const W = 1080; const H = 660;
    let body = '';
    body += node(390, 70, 300, 90, 'Para cada exame', 'nome obrigatório\n3 caminhos possíveis', {}).svg;
    body += edge(540, 175, 540, 205);
    body += diamond(540, 260, 380, 110, 'PDF OU títulos OU padrão?');
    body += node(40, 340, 300, 180, 'Caminho A · PDF', 'temLaudo = true\nlaudo instanceof File\nMIME application/pdf + nome .pdf\n+ magic bytes %PDF-\ncabeçalho/logo NÃO servem', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da' }).svg;
    body += node(390, 340, 300, 180, 'Caminho B · Títulos', 'temTopicos = true\n“Indicação - Esôfago - …”\nmínimo 2 títulos\nseparados por “ - ”', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37' }).svg;
    body += node(740, 340, 300, 180, 'Caminho C · Padrão', 'usarModeloPadrao = true\ntexto livre único do sistema\nNÃO combina com PDF\nnem com títulos', { fill: '#fff8c5', stroke: '#9a6700', titleFill: '#9a6700' }).svg;
    body += `<line x1="350" y1="260" x2="190" y2="340" stroke="#57606a" stroke-width="2"/>\n<polygon points="190,340 200,336 198,346" fill="#57606a"/>\n`;
    body += `<line x1="540" y1="315" x2="540" y2="340" stroke="#57606a" stroke-width="2"/>\n<polygon points="540,340 531,331 549,331" fill="#57606a"/>\n`;
    body += `<line x1="730" y1="260" x2="890" y2="340" stroke="#57606a" stroke-width="2"/>\n<polygon points="890,340 882,336 880,346" fill="#57606a"/>\n`;
    body += node(24, 545, W - 48, 90, 'Regra de ouro (cliente + servidor)',
      'Nenhum caminho → erro “selecione o PDF, os títulos ou o modelo padrão”. Padrão + PDF/títulos → erro de exclusividade. Servidor revalida tudo (FormData chega como string).', { fill: '#ffebe9', stroke: '#cf222e', titleFill: '#cf222e', maxChars: 120 }).svg;
    return doc('Regras de validação dos exames (3 caminhos exclusivos)', W, H, body);
  },

  'regras-negocio.svg': () => {
    const W = 1080; const H = 700;
    let body = '';
    const cards = [
      ['CPF × CNPJ', 'Sem CNPJ válido: CPF com 11\ndígitos (zeros = não informado).\nCom CNPJ: CPF opcional.', '#ddf4ff', '#0969da'],
      ['PJ sem Nome Fantasia', 'Busca de CNPJ falhou? Cliente\npreenche manual — nunca\ntrava sem mensagem.', '#fff8c5', '#9a6700'],
      ['Vendedor / Processo', 'Selects via /api/opcoes-cadastro.\n“Outros” exige nome livre.\nServidor confere pertinência.', '#dafbe1', '#1a7f37'],
      ['Usuários únicos', 'Uma pessoa = um cadastro.\nNomes iguais (normalizados)\nsão rejeitados com erro.', '#ffebe9', '#cf222e'],
      ['Uploads', 'Arquivo ≤ 10 MB (cliente +\nservidor). Submissão ≤ 35 MB\n(bodySizeLimit 35mb).', '#ddf4ff', '#0969da'],
      ['Confirmações LGPD', '3 aceites obrigatórios.\npcInfo é indício automático,\nnão prova — vai no JSON.', '#dafbe1', '#1a7f37'],
    ];
    cards.forEach(([t, b, fill, stroke], i) => {
      const x = 24 + (i % 3) * 344;
      const y = 80 + Math.floor(i / 3) * 250;
      body += node(x, y, 320, 200, t, b, { fill, stroke, titleFill: stroke }).svg;
    });
    body += node(24, 590, W - 48, 80, 'Auditoria total',
      'LOGIN · CRIAR · APROVAR · REJEITAR · EXCLUIR · RESTAURAR com userId, IP e detalhes JSON. Nada sensível vai para o git (.env, *.db e uploads ignorados).', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a', maxChars: 125 }).svg;
    return doc('Árvore de regras de negócio (validações que mais geram dúvida)', W, H, body);
  },

  'arquitetura-dados.svg': () => {
    const W = 1080; const H = 680;
    let body = '';
    body += node(24, 80, 310, 220, 'Next.js 16 App Router', 'Client: wizard (/formulario),\nlogin, admin (useActionState)\nServer: Actions + API routes\nAuth: Better Auth (sessão)', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da' }).svg;
    body += node(385, 80, 310, 220, 'SQLite + Prisma v7', 'Clinica 1—N Medico/\nExame/Dispositivo\nUser/Session/Account\nAuditLog (imutável)', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37' }).svg;
    body += node(746, 80, 310, 220, 'Jira Cloud (jira.js)', 'createIssue + anexos\nfail-open na aprovação\nretry via sincronizarJira()\nlive test gated (opt-in)', { fill: '#fff8c5', stroke: '#9a6700', titleFill: '#9a6700' }).svg;
    body += edge(334, 150, 385, 150);
    body += edge(695, 150, 746, 150, 'aprova');
    body += node(24, 340, 500, 150, 'Arquivos (LGPD)', 'data/uploads/<slug>-<ts>/{logo,assinaturas,laudos} · data/branding (override) vs public/branding (padrão)\nServidos por /api/uploads e /api/branding (sessão + anti path-traversal)', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a', maxChars: 62 }).svg;
    body += node(556, 340, 500, 150, 'Deploy e CI', 'Docker multi-stage (node:24-alpine + better-sqlite3)\nbitbucket-pipelines.yml: test (lint/build/Vitest/Playwright) → docker (push)\nVolumes: uploads, sqlite-data, branding · backup.sh/restore.sh (30 dias)', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a', maxChars: 62 }).svg;
    body += node(24, 520, W - 48, 120, 'Portas e limites',
      'Dev: :3000 · Produção (compose): :3100→:3000 · Upload: 10 MB/arquivo e 35 MB/submissão · Branding: PNG/JPEG/WebP até 5 MB por slot.', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da', maxChars: 120 }).svg;
    return doc('Arquitetura e dados (visão de deploy)', W, H, body);
  },

  'telas-estados.svg': () => {
    const W = 1080; const H = 660;
    let body = '';
    body += node(24, 80, 330, 200, '/formulario (pública)', 'Stepper 5 etapas\nvalidação por passo\nbanner cross-step\nrascunho local', {}).svg;
    body += edge(354, 180, 405, 180, 'envia');
    body += node(405, 80, 270, 200, 'Sucesso', 'Tela de confirmação\n“Cadastro enviado!”\naguarda contato\n do time', { fill: '#dafbe1', stroke: '#1a7f37', titleFill: '#1a7f37' }).svg;
    body += node(726, 80, 330, 200, '/login → /admin', 'Better Auth email+senha\nlayout protege /admin\ncookie better-auth.\nsession_token', { fill: '#fff8c5', stroke: '#9a6700', titleFill: '#9a6700' }).svg;
    body += node(24, 330, 500, 140, '/admin (lista)', 'Filtra por status: PENDENTE\nAPROVADA · REJEITADA\nconta médicos/exames/\nequipamentos por clínica', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da' }).svg;
    body += node(556, 330, 500, 140, '/admin/submissao/[id]', 'Detalhe completo\nAprovar (fail-open Jira)\nRejeitar (motivo)\nTentar Jira novamente', { fill: '#ddf4ff', stroke: '#0969da', titleFill: '#0969da' }).svg;
    body += node(24, 500, 330, 110, '/admin/usuarios', 'Criar/excluir admins\nanti auto-exclusão\ne último admin', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a' }).svg;
    body += node(375, 500, 330, 110, '/admin/branding', 'Upload logo/fundo/ícone\nrestaurar slot ou tudo\nvigência imediata (mtime)', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a' }).svg;
    body += node(726, 500, 330, 110, '/admin/auditoria', 'Quem fez o quê e quando\nfiltro ação/data\nlimite 50 + IP', { fill: '#f6f8fa', stroke: '#57606a', titleFill: '#57606a' }).svg;
    return doc('Mapa de telas e estados (público × admin)', W, H, body);
  },
};

for (const [file, render] of Object.entries(diagrams)) {
  fs.writeFileSync(path.join(OUT, file), render(), 'utf8');
  console.log('gerado:', file);
}
