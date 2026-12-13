const $ = id => document.getElementById(id);

/* 서랍 메뉴 */
const burger = $('burger'), drawer = $('drawer'), scrim = $('scrim');
const behind = [document.querySelector('.head'), $('main'), document.querySelector('.foot'), $('mcta')];
function setMenu(open) {
  drawer.hidden = scrim.hidden = !open;
  behind.forEach(el => { el.inert = open; });
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  if (open) drawer.querySelector('nav a').focus();
}
burger.onclick = () => setMenu(true);
$('closeBtn').onclick = () => { setMenu(false); burger.focus(); };
scrim.onclick = () => { setMenu(false); burger.focus(); };
/* 메뉴에서 고른 곳으로 초점도 함께 옮긴다 */
drawer.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => {
  setMenu(false);
  const t = document.querySelector(a.getAttribute('href'));
  if (t) { t.setAttribute('tabindex', '-1'); setTimeout(() => t.focus({ preventScroll: true }), 0); }
}));
document.addEventListener('keydown', e => {
  if (drawer.hidden) return;
  if (e.key === 'Escape') { setMenu(false); burger.focus(); }
  if (e.key === 'Tab') { // 메뉴가 열려 있는 동안 초점을 메뉴 안에 둔다
    const f = drawer.querySelectorAll('button, a'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* 가구 구상안 (제작 전) */
const plans = [
 ['WINDOW BENCH','창가 벤치','햇살을 바라보는 긴 의자와 아늑한 숨숨집','M30 130V77Q30 67 40 67H218Q228 67 228 77V130ZM30 77H228M150 130V112A26 26 0 0 1 202 112V130M46 130V141H59V130M200 130V141H213V130M49 89H125V119H49ZM82 96H92'],
 ['STEP SHELF','오름 선반','자주 오르는 길에 맞춰 놓는 작은 디딤판','M25 127H110V136H25ZM90 85H174V94H90ZM152 43H236V52H152ZM42 136V150L62 136M107 94V108L127 94M169 52V66L189 52'],
 ['CURL BED','둥지 침대','몸을 둥글게 말고 기댈 수 있는 낮은 잠자리','M30 95Q130 143 230 95L219 125Q130 167 41 125ZM30 95Q28 52 75 66Q130 83 185 66Q232 52 230 95M41 100Q130 58 219 100M59 133V146H77V139M201 133V146H183V139'],
 ['SIDE TABLE','곁 테이블','책과 찻잔 아래 고양이만의 작은 방','M49 51H211V62H49ZM63 62V140H197V62M90 140V110A40 40 0 0 1 170 110V140M140 27H168L165 51H143ZM168 30Q187 30 166 44'],
 ['SCREEN CABINET','가림 수납장','화장실과 생활 공간을 나누는 가구','M38 44H222V140H38ZM38 55H222M120 55V140M98 68H106M140 140V108A30 30 0 0 1 200 108V140M55 110H98M55 117H98']
];
plans.forEach(([en, title, desc, path], i) => {
  const s = document.createElement('section');
  s.className = 'pb t' + (i + 1);
  s.setAttribute('aria-label', title + ' 구상안');
  s.innerHTML = '<p class="en rv">' + en + '</p><h3 class="rv">' + title + '</h3><p class="d rv">' + desc +
    '</p><svg viewBox="0 0 260 180" aria-hidden="true"><path d="' + path + '"/></svg><span class="state">구상안 · 제작 전</span>' +
    '<a class="order" href="#order">이 가구로 가상 주문<span class="hp"> (' + title + ')</span></a>';
  s.querySelector('.order').addEventListener('click', e => {
    e.preventDefault();
    // 확인·접수 화면에 있었다면 주문서로 돌아가서 고른 가구를 넣는다 (확인한 내용과 달라지지 않도록).
    if (!$('ordDone').hidden) $('ord').reset();
    $('ordFill').hidden = false; $('ordCheck').hidden = $('ordDone').hidden = true; $('ordMsg').textContent = '';
    $('oProduct').value = title;
    $('oProduct').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('oProduct').focus({ preventScroll: true });
  });
  $('banners').append(s);
  $('item').add(new Option(title, title));
  $('oProduct').add(new Option(title, title));
});

/* 만든 가구 기록 (works.js 에 적은 것만) */
const works = Array.isArray(window.BREVEA_WORKS) ? window.BREVEA_WORKS : [];
if (!works.length) {
  $('works').innerHTML = '<div class="empty">아직 실린 가구가 없습니다. 첫 가구를 준비하고 있습니다.<small>완성되면 실제 사진과 함께 이곳에 싣습니다.</small></div>';
}
for (const w of works) {
  const a = document.createElement('article'); a.className = 'tile';
  const pic = document.createElement('div'); pic.className = 'pic';
  if (w.사진) { const img = document.createElement('img'); img.src = w.사진; img.alt = w.이름 || ''; img.loading = 'lazy'; pic.append(img); }
  const h = document.createElement('h3'); h.textContent = w.이름 || '';
  const p = document.createElement('p'); p.textContent = [w.나무, w.날짜, w.설명].filter(Boolean).join(' · ');
  a.append(pic, h, p); $('works').append(a);
}

/* 나타나기 */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .12 }) : null;
document.querySelectorAll('.rv').forEach(el => io ? io.observe(el) : el.classList.add('in'));

/* 폰 아래 상담 단추 */
/* 첫 화면, 가상 주문, 문의 칸이 보이는 동안에는 글을 가리지 않도록 숨김 */
const seen = new Set();
if (io) {
  const ob = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    $('mcta').classList.toggle('off', seen.size > 0);
  }, { threshold: 0 });
  ob.observe(document.querySelector('.hero')); ob.observe($('contact')); ob.observe($('order'));
} else $('mcta').classList.remove('off');

/* 상담 문의 → /api/inquiry (Supabase 저장, 기존과 동일) */
const form = $('inq'), fields = form.querySelector('fieldset'), formMsg = $('formMsg');
let sending = false;
fields.disabled = false; // 스크립트가 준비된 뒤에만 보낼 수 있다 (주소창에 개인정보가 붙지 않도록)
$('jsnote').hidden = true;
function say(text, field) {
  formMsg.textContent = text;
  (field || formMsg).focus({ preventScroll: true });
  formMsg.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
form.addEventListener('invalid', () => { formMsg.textContent = ''; }, true);
const LABELS = { name: '성함', contact: '연락처', item: '원하는 가구', message: '문의 내용', consent: '개인정보 저장 동의' };
const ASK = { name: '성함을', contact: '연락처를', message: '문의 내용을' };
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (sending) return;
  const data = Object.fromEntries(new FormData(form));
  data.consent = form.elements.consent.checked;
  for (const k of ['name', 'contact', 'message']) data[k] = (data[k] || '').trim();
  const empty = ['name', 'contact', 'message'].find(k => !data[k]);
  if (empty) { say(ASK[empty] + ' 입력해 주세요.', form.elements[empty]); return; }
  if (data.contact.length < 3) { say('연락처를 3자 이상 입력해 주세요.', form.elements.contact); return; }
  sending = true; fields.disabled = true; formMsg.textContent = '보내는 중입니다.';
  try {
    const res = await fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (res.status === 400) {
      const err = (await res.json().catch(() => ({}))).error;
      say((LABELS[err] ? LABELS[err] + ' 칸을 ' : '입력한 내용을 ') + '확인해 주세요. 입력한 내용은 그대로 있습니다.');
      return;
    }
    if (!res.ok) throw new Error(res.status);
    form.reset(); say('문의가 접수되었습니다. 고맙습니다.');
  } catch {
    say('보내지 못했습니다. 입력한 내용은 그대로 있으니 잠시 뒤 다시 눌러 주세요.');
  } finally { sending = false; fields.disabled = false; }
});

/* 가상 주문 → /api/order (Supabase test_orders, 결제 없음). 계약: docs/ORDER_CONTRACT.md */
(() => {
  const f = $('ord'), box = f.querySelector('fieldset'), msg = $('ordMsg');
  const fill = $('ordFill'), check = $('ordCheck'), done = $('ordDone');
  const KEY = 'brevea-test-order-id';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() :
    '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
  // 같은 주문을 다시 보내도(재시도·새로고침) 같은 번호를 쓰고, 접수된 뒤에만 새로 만든다.
  let rid;
  try { rid = sessionStorage.getItem(KEY); } catch {}
  if (!rid) { rid = newId(); try { sessionStorage.setItem(KEY, rid); } catch {} }
  let sending = false;
  box.disabled = false; $('ordJs').hidden = true;

  // 오류는 해당 칸 바로 아래에 적고(화면 안에 보이도록) 칸에 초점을 둔다. 칸이 없으면 아래 안내 줄에 적는다.
  const clearErr = () => { f.querySelectorAll('.ferr').forEach(e => e.remove()); f.querySelectorAll('[aria-invalid]').forEach(e => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-errormessage'); }); };
  const tell = (t, el) => {
    clearErr();
    if (el && el.focus) {
      const e = document.createElement('p'); e.className = 'ferr'; e.id = 'ferr'; e.textContent = t;
      const box = el.closest('.dims') || (el.type !== 'checkbox' && el.closest('label'));
      if (box) box.append(e); else (el.closest('label') || el).after(e);
      el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-errormessage', 'ferr');
      msg.textContent = t; // 화면낭독기용 알림
      el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true });
      return;
    }
    msg.textContent = t; msg.focus({ preventScroll: true }); msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const show = (part, focusEl) => {
    fill.hidden = part !== fill; check.hidden = part !== check; done.hidden = part !== done;
    if (focusEl) { focusEl.focus({ preventScroll: true }); f.scrollIntoView({ block: 'start' }); }
  };
  const MAIL = /^[a-z0-9._%+-]+@example\.com$/i;
  const TOPIC = { width: '폭은', depth: '깊이는', height: '높이는' };
  const REAL = /[a-z0-9._%+-]+@(?!example\.com\b)[a-z0-9.-]+\.[a-z]{2,}|\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{4}/i;
  const FIELD = { product: '가구', wood: '나무', width: '폭', depth: '깊이', height: '높이', catNote: '고양이 이야기', qty: '수량', receive: '받는 방법', name: '이름', contact: '가상 이메일', message: '요청 내용', consent: '동의', requestId: '주문 번호' };

  function read() {
    const d = Object.fromEntries(new FormData(f));
    for (const k of Object.keys(d)) d[k] = String(d[k]).trim();
    d.consent = f.elements.consent.checked;
    return d;
  }
  function problem(d) {
    if (!d.name) return ['이름을 입력해 주세요.', 'name'];
    if (!MAIL.test(d.contact)) return ['가상 이메일은 @example.com 으로 끝나야 합니다. 예: test@example.com', 'contact'];
    if (!d.message) return ['요청 내용을 입력해 주세요.', 'message'];
    for (const k of ['width', 'depth', 'height']) {
      if (d[k] && !(/^\d+$/.test(d[k]) && +d[k] >= 10 && +d[k] <= 400)) return [TOPIC[k] + ' 10~400 사이의 숫자(cm)로 적거나 비워 두세요.', k];
    }
    for (const k of ['name', 'catNote', 'message']) if (REAL.test(d[k] || '')) return [FIELD[k] + '에 전화번호나 실제 메일 주소처럼 보이는 내용이 있습니다. 지워 주세요.', k];
    if (!d.consent) return ['저장 동의에 체크해 주세요.', 'consent'];
  }
  const toCheck = () => {
    const d = read(), p = problem(d);
    if (p) { tell(p[0], f.elements[p[1]]); return; }
    msg.textContent = ''; clearErr();
    const size = ['width', 'depth', 'height'].map(k => d[k] ? FIELD[k] + ' ' + d[k] + 'cm' : '').filter(Boolean).join(' · ') || '상담 때 재기';
    const rows = [['가구', d.product], ['나무', d.wood], ['자리 크기', size], ['수량', d.qty + '개'], ['받는 방법', d.receive],
      ['고양이 이야기', d.catNote || '—'], ['이름', d.name], ['가상 이메일', d.contact], ['요청 내용', d.message], ['결제', '없음 (가상 주문)']];
    const dl = $('summary'); dl.textContent = '';
    for (const [k, v] of rows) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
    show(check, $('checkTitle'));
  };
  $('toCheck').addEventListener('click', toCheck);
  $('backBtn').addEventListener('click', () => { msg.textContent = ''; clearErr(); show(fill, f.elements.product); });
  $('newOrder').addEventListener('click', () => { f.reset(); msg.textContent = ''; clearErr(); show(fill, f.elements.product); });

  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    if (check.hidden) { if (!fill.hidden) toCheck(); return; } // 주문서에서 Enter → 확인 화면으로
    const d = read(), p = problem(d);
    if (p) { show(fill); tell(p[0], f.elements[p[1]]); return; }
    const body = { requestId: rid, product: d.product, wood: d.wood, width: d.width, depth: d.depth, height: d.height,
      catNote: d.catNote, qty: d.qty, receive: d.receive, name: d.name, contact: d.contact, message: d.message, consent: true, website: d.website };
    sending = true; box.disabled = true; msg.textContent = '가상 주문을 보내는 중입니다.';
    try {
      // 응답이 15초 안에 없으면 끊고 다시 누를 수 있게 한다 (같은 requestId 로 다시 보내므로 중복 접수 없음).
      const res = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
      if (res.status === 400) {
        const err = (await res.json().catch(() => ({}))).error;
        show(fill);
        const el = f.elements[err];
        tell((FIELD[err] ? FIELD[err] + ' 칸을 ' : '입력한 내용을 ') + '확인해 주세요. 입력한 내용은 그대로 있습니다.', el && el.focus ? el : null);
        return;
      }
      if (res.status === 409) {
        // 같은 주문번호로 다른 내용이 이미 접수됨 (앞서 보낸 것이 접수됐을 수 있음). 새 번호로 바꿔 다시 보낼 수 있게 한다.
        rid = newId(); try { sessionStorage.setItem(KEY, rid); } catch {}
        tell('앞서 보낸 가상 주문이 이미 접수되어 있어(바뀌기 전 내용) 바뀐 내용을 같은 번호로 넣을 수 없습니다. 바뀐 내용을 새 주문으로 따로 넣으려면 「가상 주문 넣기」를 한 번 더 눌러 주세요.');
        return;
      }
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.orderCode) throw new Error(res.status);
      $('orderCode').textContent = out.orderCode;
      rid = newId(); try { sessionStorage.setItem(KEY, rid); } catch {}
      f.reset(); msg.textContent = '';
      show(done, $('doneTitle'));
    } catch {
      tell('보내지 못했습니다. 입력한 내용은 그대로 있으니 잠시 뒤 「가상 주문 넣기」를 다시 눌러 주세요. 내용을 바꾸지 않고 다시 누르면 주문은 한 번만 접수됩니다.');
    } finally { sending = false; box.disabled = false; }
  });
})();

/* 나무 비교에서 고른 나무 표시, 오름 선반일 때만 치수 안내 */
(() => {
  const wood = $('oWood'), prod = $('oProduct'), guide = $('shelfGuide');
  const syncWood = () => $('woods').querySelectorAll('li').forEach(li => li.classList.toggle('on', li.dataset.wood === wood.value));
  const syncGuide = () => { guide.hidden = prod.value !== '오름 선반'; };
  wood.addEventListener('change', syncWood); prod.addEventListener('change', syncGuide);
  $('ord').addEventListener('reset', () => setTimeout(() => { syncWood(); syncGuide(); }));
  // 구상안 단추가 값을 바꿀 때도 반영
  document.querySelectorAll('.pb .order').forEach(a => a.addEventListener('click', () => setTimeout(syncGuide)));
  syncWood(); syncGuide();
})();
