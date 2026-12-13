// 가상(연습) 주문을 수파베이스 test_orders 표에 넣는다. 결제는 없다.
// 계약: docs/ORDER_CONTRACT.md (v1.1). 주소와 공개용 열쇠는 Vercel 환경변수에서만 읽고, 손님 정보는 로그에 남기지 않는다.
const PRODUCTS = ['창가 벤치', '오름 선반', '둥지 침대', '곁 테이블', '가림 수납장'];
const WOODS = ['오크', '월넛', '애쉬', '상담 후 결정'];
const RECEIVES = ['배송', '방문 수령', '상담 후 결정'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TEST_MAIL = /^[a-z0-9._%+-]+@example\.com$/i;

// 자유 글 칸에 실제 연락처(전화번호, example.com 이 아닌 메일)처럼 보이는 것이 있으면 받지 않는다.
const REAL = /[a-z0-9._%+-]+@(?!example\.com\b)[a-z0-9.-]+\.[a-z]{2,}|\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{4}/i;
const text = (v, min, max) => {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  return s.length >= min && s.length <= max && !REAL.test(s) ? s : undefined;
};
const optText = (v, max) => (v === undefined || v === null || v === '') ? null : (text(v, 0, max) ?? undefined);
// 숫자는 정수 또는 숫자만 있는 글자만 받는다 (1e2, 0x64, true 등은 거절).
const int = v => (typeof v === 'number' && Number.isInteger(v)) ? v : (typeof v === 'string' && /^\d{1,4}$/.test(v.trim()) ? Number(v.trim()) : NaN);
const size = v => {
  if (v === undefined || v === null || v === '') return null;
  const n = int(v);
  return n >= 10 && n <= 400 ? n : undefined;
};
const orderCode = id => 'T-' + id.slice(0, 8).toUpperCase();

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

  const b = req.body;
  if (!b || typeof b !== 'object' || Array.isArray(b)) return res.status(400).json({ error: 'body' });
  if (b.website) return res.status(400).json({ error: 'spam' });

  const row = {
    request_id: typeof b.requestId === 'string' && UUID.test(b.requestId) ? b.requestId.toLowerCase() : undefined,
    product: PRODUCTS.includes(b.product) ? b.product : undefined,
    wood: b.wood === undefined || b.wood === '' ? '상담 후 결정' : (WOODS.includes(b.wood) ? b.wood : undefined),
    width_cm: size(b.width),
    depth_cm: size(b.depth),
    height_cm: size(b.height),
    cat_note: optText(b.catNote, 300),
    qty: b.qty === undefined || b.qty === '' ? 1 : ([1, 2, 3].includes(int(b.qty)) ? int(b.qty) : undefined),
    receive: b.receive === undefined || b.receive === '' ? '상담 후 결정' : (RECEIVES.includes(b.receive) ? b.receive : undefined),
    name: text(b.name, 1, 60),
    contact: (() => { const c = typeof b.contact === 'string' ? b.contact.trim() : ''; return c.length <= 120 && TEST_MAIL.test(c) ? c : undefined; })(),
    message: text(b.message, 1, 2000),
    consent: b.consent === true ? true : undefined
  };
  if (row.cat_note === '') row.cat_note = null;
  // 잘못된 첫 칸을 화면에 알려 준다 (계약의 필드 이름으로).
  const NAMES = { request_id: 'requestId', width_cm: 'width', depth_cm: 'depth', height_cm: 'height', cat_note: 'catNote' };
  const bad = Object.keys(row).find(k => row[k] === undefined);
  if (bad) return res.status(400).json({ error: NAMES[bad] || bad });

  const { SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return res.status(503).json({ error: 'config' });

  // 넣기는 submit_test_order 함수로만 한다 (익명은 표를 직접 넣기·읽기 못 함).
  // 같은 requestId + 같은 공통 내용 → 같은 주문번호(200), 다른 내용 → 409 conflict.
  let out;
  try {
    const saved = await fetch(SUPABASE_URL + '/rest/v1/rpc/submit_test_order', {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_request_id: row.request_id, p_product: row.product, p_wood: row.wood, p_width: row.width_cm, p_depth: row.depth_cm,
        p_height: row.height_cm, p_cat_note: row.cat_note, p_qty: row.qty, p_receive: row.receive, p_name: row.name,
        p_contact: row.contact, p_message: row.message, p_consent: row.consent
      }),
      signal: AbortSignal.timeout(8000)
    });
    if (!saved.ok) {
      console.error('order insert failed', saved.status);
      return res.status(502).json({ error: 'save' });
    }
    out = (await saved.json())[0];
  } catch {
    console.error('order insert unreachable');
    return res.status(502).json({ error: 'save' });
  }
  if (!out || !['created', 'duplicate', 'conflict'].includes(out.result)) return res.status(502).json({ error: 'save' });
  if (out.result === 'conflict') return res.status(409).json({ error: 'conflict' });
  const duplicate = out.result === 'duplicate';
  return res.status(duplicate ? 200 : 201).json({
    ok: true, orderCode: out.order_code || orderCode(row.request_id), status: '미검토', test: true, duplicate
  });
};
