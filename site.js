const $ = id => document.getElementById(id);

/* 서랍 메뉴 */
const burger = $('burger'), drawer = $('drawer'), scrim = $('scrim');
function setMenu(open) {
  drawer.hidden = scrim.hidden = !open;
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  if (open) drawer.querySelector('nav a').focus();
}
burger.onclick = () => setMenu(true);
$('closeBtn').onclick = () => { setMenu(false); burger.focus(); };
scrim.onclick = () => setMenu(false);
drawer.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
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
    '</p><svg viewBox="0 0 260 180" aria-hidden="true"><path d="' + path + '"/></svg><span class="state">구상안 · 제작 전</span>';
  $('banners').append(s);
  $('item').add(new Option(title, title));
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
/* 첫 화면과 문의 칸이 보이는 동안에는 글을 가리지 않도록 숨김 */
const seen = new Set();
if (io) {
  const ob = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
    $('mcta').classList.toggle('off', seen.size > 0);
  }, { threshold: 0 });
  ob.observe(document.querySelector('.hero')); ob.observe($('contact'));
}

/* 상담 문의 → /api/inquiry (Supabase 저장, 기존과 동일) */
const form = $('inq'), fields = form.querySelector('fieldset'), formMsg = $('formMsg');
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (fields.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  data.consent = form.elements.consent.checked;
  fields.disabled = true; formMsg.textContent = '보내는 중입니다.';
  try {
    const res = await fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    if (!res.ok) throw new Error(res.status);
    form.reset(); formMsg.textContent = '문의가 접수되었습니다. 고맙습니다.';
  } catch {
    formMsg.textContent = '보내지 못했습니다. 입력한 내용은 그대로 있으니 잠시 뒤 다시 눌러 주세요.';
  } finally { fields.disabled = false; }
});
