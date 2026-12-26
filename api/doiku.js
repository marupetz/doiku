/**
 * ============================================================
 * DOI'KU — Vercel Serverless Function Proxy (api/doiku.js)
 * ============================================================
 * Opsional: Letakkan file ini di folder /api/doiku.js pada repo
 * Vercel Anda agar URL Apps Script & API_TOKEN tidak terekspos
 * di sisi browser pengguna.
 *
 * Environment Variables wajib di Vercel Dashboard:
 * - APPS_SCRIPT_URL : URL Web App (/exec) dari Google Apps Script
 * - API_TOKEN       : Token rahasia yang sama dengan di Code.gs
 *
 * Opsional:
 * - DOIKU_PIN       : PIN masuk agar endpoint tidak bisa diakses publik
 */

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Gunakan metode POST.' });
  }

  const scriptUrl = process.env.APPS_SCRIPT_URL;
  const apiToken = process.env.API_TOKEN;
  const accessPin = process.env.DOIKU_PIN || '';

  if (!scriptUrl || !apiToken) {
    return res.status(500).json({
      ok: false,
      error: 'Environment Variables APPS_SCRIPT_URL dan API_TOKEN belum diatur di Vercel.'
    });
  }

  try {
    const body = typeof req.body === 'string'
      ? JSON.parse(req.body || '{}')
      : (req.body || {});

    if (accessPin && String(body.pin || '') !== String(accessPin)) {
      return res.status(401).json({ ok: false, error: 'PIN akses salah.' });
    }

    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: body.action,
        payload: body.payload,
        id: body.id,
        kategori: body.kategori,
        token: apiToken
      }),
      redirect: 'follow'
    });

    const text = await upstream.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
      return res.status(502).json({
        ok: false,
        error: 'Respons Apps Script bukan JSON. Pastikan akses Web App diatur ke "Siapa saja" (Anyone).'
      });
    }
    return res.status(200).json(json);
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err && err.message ? err.message : 'Gagal menghubungi Google Apps Script.'
    });
  }
};
