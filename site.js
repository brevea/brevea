const $ = id => document.getElementById(id);
const menu = document.querySelector('.menu');
function toggle(open) {
  $('links').classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
  menu.textContent=open?'×':'☰';
}
menu.onclick=()=>toggle(!$('links').classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
const plans=[
 ['창가 벤치','햇살을 바라보는 긴 의자와 아늑한 숨숨집','M30 130V77Q30 67 40 67H218Q228 67 228 77V130ZM30 77H228M150 130V112A26 26 0 0 1 202 112V130M46 130V141H59V130M200 130V141H213V130M49 89H125V119H49ZM82 96H92'],
 ['오름 선반','자주 오르는 길에 맞춰 놓는 작은 디딤판','M25 127H110V136H25ZM90 85H174V94H90ZM152 43H236V52H152ZM42 136V150L62 136M107 94V108L127 94M169 52V66L189 52'],
 ['둥지 침대','몸을 둥글게 말고 기댈 수 있는 낮은 잠자리','M30 95Q130 143 230 95L219 125Q130 167 41 125ZM30 95Q28 52 75 66Q130 83 185 66Q232 52 230 95M41 100Q130 58 219 100M59 133V146H77V139M201 133V146H183V139'],
 ['곁 테이블','책과 찻잔 아래 고양이만의 작은 방','M49 51H211V62H49ZM63 62V140H197V62M90 140V110A40 40 0 0 1 170 110V140M140 27H168L165 51H143ZM168 30Q187 30 166 44'],
 ['가림 수납장','화장실과 생활 공간을 나누는 가구','M38 44H222V140H38ZM38 55H222M120 55V140M98 68H106M140 140V108A30 30 0 0 1 200 108V140M55 110H98M55 117H98']
];
for(const [i,[title,desc,path]] of plans.entries()){
 const card=document.createElement('article');
 card.innerHTML='<svg viewBox="0 0 260 180" aria-hidden="true"><path d="'+path+'"/></svg><h3>'+title+'</h3><p>'+desc+'</p>';
 $('cards').append(card);
 $('item').add(new Option(title,title));
}
for(const [id,dir] of [['prev',-1],['next',1]]) $(id).onclick=()=>{
 const el=$('cards'),max=el.scrollWidth-el.clientWidth;
 el.scrollLeft=dir>0&&el.scrollLeft>=max-2?0:dir<0&&el.scrollLeft<2?max:el.scrollLeft+dir*(el.firstChild.offsetWidth+24);
};
for(const w of window.BREVEA_WORKS){
 const p=document.createElement('p');p.textContent=[w.이름,w.나무,w.날짜,w.설명].filter(Boolean).join(' · ');$('works').append(p);
}
if(!$('works').childElementCount)$('works').textContent='첫 제작 기록을 준비하고 있습니다.';
const form=$('inq'),fields=form.querySelector('fieldset'),formMsg=$('formMsg');
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(fields.disabled)return;
 const data=Object.fromEntries(new FormData(form));
 data.consent=form.elements.consent.checked;
 fields.disabled=true;formMsg.textContent='보내는 중입니다.';
 try{
  const res=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!res.ok)throw new Error(res.status);
  form.reset();formMsg.textContent='문의가 접수되었습니다. 고맙습니다.';
 }catch{
  formMsg.textContent='보내지 못했습니다. 입력한 내용은 그대로 있으니 잠시 뒤 다시 눌러 주세요.';
 }finally{fields.disabled=false}
});
