// 상담 문의를 수파베이스 inquiries 표에 넣는다.
// 주소와 공개용 열쇠는 Vercel 환경변수에서만 읽고, 손님 정보는 로그에 남기지 않는다.
const LIMITS = { name: [1, 60], contact: [3, 120], item: [0, 60], message: [1, 2000] };

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method' });
  }

  let sameSite = false;
  try { sameSite = new URL(req.headers.origin).host === req.headers.host; } catch {}
  if (!sameSite) return res.status(403).json({ error: 'origin' });
  if (!String(req.headers['content-type']).startsWith('application/json')) {
    return res.status(415).json({ error: 'type' });
  }

  let body;
  try { body = req.body; } catch {}
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'body' });
  // 사람에게는 보이지 않는 칸이 채워져 있으면 자동 프로그램으로 본다.
  if (body.website) return res.status(400).json({ error: 'spam' });
  if (body.consent !== true) return res.status(400).json({ error: 'consent' });

  const row = {};
  for (const [key, [min, max]] of Object.entries(LIMITS)) {
    const value = typeof body[key] === 'string' ? body[key].trim() : '';
    if (value.length < min || value.length > max) return res.status(400).json({ error: key });
    row[key] = value || null;
  }

  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return res.status(503).json({ error: 'config' });

  try {
    const saved = await fetch(SUPABASE_URL + '/rest/v1/inquiries', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(8000)
    });
    if (!saved.ok) {
      console.error('inquiry insert failed', saved.status);
      return res.status(502).json({ error: 'save' });
    }
  } catch {
    console.error('inquiry insert unreachable');
    return res.status(502).json({ error: 'save' });
  }
  return res.status(201).json({ ok: true });
};
