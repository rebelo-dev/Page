/**
 * POST /api/contact : Cloudflare Pages Function
 *
 * Envia o pedido de orçamento por email através do Resend (via HTTP, sem SDK).
 *
 * Variáveis de ambiente (Cloudflare Pages > Settings > Environment variables):
 *   RESEND_API_KEY   chave da API do Resend (obrigatória)
 *   CONTACT_TO       email destinatário (ex.: geral@hcaixilharia.com)
 *   CONTACT_FROM     remetente verificado (ex.: website@hcaixilharia.com)
 *
 * Segurança: validação no servidor, honeypot, limite de tamanho e rate limiting
 * por IP. Para proteção de produção robusta, adicionar também uma regra de
 * Rate Limiting no painel da Cloudflare (ver docs.md).
 */

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 5;
const MAX_BODY_BYTES = 10 * 1024;

const SERVICOS = ['pvc', 'aluminio', 'estores', 'completo'];

// Nota: o Map vive por instância (isolate). É suficiente como primeira barreira,
// mas não substitui uma regra de rate limiting no edge/Cloudflare.
const rateLimitStore = new Map();

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function clean(value, maxLength) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    if (rateLimitStore.size > 5000) {
      for (const [key, value] of rateLimitStore) {
        if (now > value.resetAt) rateLimitStore.delete(key);
      }
    }
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX;
}

function buildEmail(fields) {
  const rows = [
    ['Nome / Empresa', fields.nome],
    ['Email', fields.email],
    ['Telefone', fields.telefone || ':'],
    ['Sistema pretendido', fields.servico || ':'],
    ['Mensagem', fields.mensagem || ':']
  ];

  const rowsHtml = rows
    .map(function (row) {
      return (
        '<tr>' +
        '<td style="padding:8px 12px;border:1px solid #e5e5e5;background:#f7f7f8;font-weight:600;white-space:nowrap;">' +
        escapeHtml(row[0]) +
        '</td>' +
        '<td style="padding:8px 12px;border:1px solid #e5e5e5;">' +
        escapeHtml(row[1]).replace(/\n/g, '<br>') +
        '</td>' +
        '</tr>'
      );
    })
    .join('');

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;color:#2B2C2E;max-width:640px;">' +
    '<h2 style="margin:0 0 16px;font-size:18px;">Pedido de orçamento</h2>' +
    '<table style="border-collapse:collapse;width:100%;font-size:14px;">' +
    rowsHtml +
    '</table>' +
    '<p style="margin-top:16px;font-size:12px;color:#777;">' +
    'Recebido através do formulário do website.' +
    '</p>' +
    '</div>'
  );
}

export async function onRequestPost(context) {
  const request = context.request;
  const env = context.env;

  try {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.indexOf('application/json') === -1) {
      return json({ message: 'Pedido inválido.' }, 415);
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json({ message: 'Pedido demasiado grande.' }, 413);
    }

    let body;
    try {
      body = JSON.parse(raw);
    } catch (error) {
      return json({ message: 'Pedido inválido.' }, 400);
    }

    // Honeypot: bots preenchem este campo escondido.
    if (body.website) {
      return json({ ok: true });
    }

    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (isRateLimited(ip)) {
      return json({ message: 'Demasiados pedidos. Tente novamente dentro de um minuto.' }, 429);
    }

    const nome = clean(body.nome, 120);
    const email = clean(body.email, 160);
    const telefone = clean(body.telefone, 40);
    const mensagem = clean(body.mensagem, 2000);
    const servico = SERVICOS.indexOf(clean(body.servico, 40)) !== -1 ? clean(body.servico, 40) : '';
    const rgpd = body.rgpd === true || body.rgpd === 'true' || body.rgpd === 'on' || body.rgpd === '1';

    if (!nome || !email || !rgpd) {
      return json({ message: 'Preencha os campos obrigatórios e aceite a Política de Privacidade.' }, 422);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return json({ message: 'Indique um endereço de email válido.' }, 422);
    }

    const apiKey = env.RESEND_API_KEY;
    const from = env.CONTACT_FROM;
    const to = env.CONTACT_TO;

    if (!apiKey || !from || !to) {
      console.error('contact: variáveis RESEND_API_KEY / CONTACT_FROM / CONTACT_TO em falta.');
      return json({ message: 'O serviço de email não está configurado.' }, 503);
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: from,
        to: [to],
        reply_to: email,
        subject: 'Pedido de orçamento : ' + nome,
        html: buildEmail({ nome: nome, email: email, telefone: telefone, servico: servico, mensagem: mensagem })
      })
    });

    if (!resendResponse.ok) {
      const detail = await resendResponse.text().catch(function () { return ''; });
      console.error('contact: Resend falhou', resendResponse.status, detail);
      return json({ message: 'Não foi possível enviar o pedido neste momento. Tente novamente mais tarde.' }, 502);
    }

    return json({ ok: true });
  } catch (error) {
    console.error('contact: erro inesperado', error);
    return json({ message: 'Ocorreu um erro inesperado. Tente novamente.' }, 500);
  }
}