/*
 * ZOUL 众乐运动 · 父亲节 H5 前端演示版
 * 可编辑入口：BRAND、QUESTIONS、WHEEL_SEGMENTS、LIMITED_PHYSICAL_PRIZES。
 * 正式上线需接入后端：跨用户抽奖限额、用户身份、中奖登记、公开表白墙审核。
 */
const BRAND = {
  name: 'ZOUL 众乐运动',
  color: '#d6df21',
  deep: '#bac400',
  ink: '#202725',
  publicAccount: 'ZOUL 众乐运动',
  dateText: '父亲节 · 6 月 21 日',
  campaign: '爸气挥拍，爱要大声说',
  apiMode: false, // 正式接入后端后改为 true
};

const QUESTIONS = [
  { title: '爸爸最常说的一句话是什么？', options: ['注意身体', '别太累了', '有空回家吃饭', '都可以，你决定'] },
  { title: '最想和爸爸一起完成哪一件事？', options: ['一起吃顿饭', '一起旅行', '一起运动', '拍一张新的合照'] },
  { title: '哪一种运动适合一家人轻松参与？', options: ['匹克球', '匹克球', '匹克球', '还是匹克球'] },
];

const WHEEL_SEGMENTS = [
  { label: 'ZOUL\n匹克球', type: 'physical-ball', short: 'ZOUL 匹克球' },
  { label: '电子\n表白卡', type: 'ecard', short: '父亲节电子表白卡' },
  { label: '谢谢\n参与', type: 'none', short: '谢谢参与' },
  { label: '品牌\n护腕', type: 'physical-wristband', short: '品牌护腕' },
  { label: '电子\n表白卡', type: 'ecard', short: '父亲节电子表白卡' },
  { label: '谢谢\n参与', type: 'none', short: '谢谢参与' },
  { label: '一拍\n即合', type: 'ecard', short: '父亲节电子表白卡' },
  { label: '谢谢\n参与', type: 'none', short: '谢谢参与' },
];

// 演示版：在同一个浏览器中模拟“仅两个用户分别中两个实物奖”。
// 正式版务必由后端接口控制全局库存与用户去重。
const LIMITED_PHYSICAL_PRIZES = {
  'physical-ball': { quota: 1, label: 'ZOUL 匹克球' },
  'physical-wristband': { quota: 1, label: '品牌护腕' },
};

const state = {
  page: 'home',
  message: localStorage.getItem('zoul_fd_message') || '',
  nickname: localStorage.getItem('zoul_fd_nickname') || '',
  photoData: localStorage.getItem('zoul_fd_photo') || '',
  attempts: Number(localStorage.getItem('zoul_fd_attempts') || 0),
  messageSubmitted: localStorage.getItem('zoul_fd_submitted') === '1',
  quizCompleted: localStorage.getItem('zoul_fd_quiz_done') === '1',
  quizIndex: 0,
  answers: [],
  lastPrize: { type:'ecard', short:'父亲节电子表白卡' },
  spinning: false,
  rotation: 0,
};

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const toast = (msg) => { const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._timer); t._timer=setTimeout(()=>t.classList.remove('show'),2200); };
const safeText = (text='') => text.replace(/[&<>"']/g, s=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[s]));

function go(page){
  $$('.page').forEach(p=>p.classList.toggle('active',p.dataset.page===page));
  state.page=page;
  if(page==='wheel'){ drawWheel(); updateChance(); }
  if(page==='share') generateShareCard();
  if(page==='wall') renderWall();
  window.scrollTo(0,0);
}
$$('[data-go]').forEach(btn=>btn.addEventListener('click',()=>go(btn.dataset.go)));

// Rules modal
const rules=$('#rulesModal');
$$('[data-open-rules]').forEach(b=>b.addEventListener('click',()=>{rules.classList.add('show');rules.setAttribute('aria-hidden','false')}));
$$('[data-close-rules]').forEach(b=>b.addEventListener('click',()=>{rules.classList.remove('show');rules.setAttribute('aria-hidden','true')}));
rules.addEventListener('click',e=>{if(e.target===rules){rules.classList.remove('show');rules.setAttribute('aria-hidden','true')}});

// Message wall
const messageInput=$('#messageInput');
messageInput.value=state.message;
$('#charCount').textContent=messageInput.value.length;
messageInput.addEventListener('input',()=>{ $('#charCount').textContent=messageInput.value.length; });
$$('input[name="publish"]').forEach(input=>input.addEventListener('change',()=>$('#nicknameWrap').classList.toggle('hidden',input.value!=='nickname'||!input.checked)));
$('#nicknameInput').value=state.nickname;

$('#photoInput').addEventListener('change', e=>{
  const file=e.target.files[0]; if(!file) return;
  if(file.size>6*1024*1024){ toast('照片请控制在 6MB 以内'); return; }
  const reader=new FileReader();
  reader.onload=()=>{ state.photoData=reader.result; try{ if(file.size<2*1024*1024) localStorage.setItem('zoul_fd_photo',state.photoData); else localStorage.removeItem('zoul_fd_photo'); }catch{ localStorage.removeItem('zoul_fd_photo'); } toast('照片已保存，仅用于你的分享卡'); };
  reader.readAsDataURL(file);
});

const defaultPosts = [
  {name:'匿名小球友', text:'爸爸，谢谢你一直用自己的方式关心我。等有空，我们一起去球场挥几拍。', icon:'🏓'},
  {name:'匿名用户', text:'希望你少一点操心，多一点属于自己的快乐。父亲节快乐！', icon:'💛'},
  {name:'小Z', text:'以前总觉得陪伴来日方长，今年想和你拍一张新的合照。', icon:'✨'},
];
function getPosts(){ try{return JSON.parse(localStorage.getItem('zoul_fd_posts')||'[]')}catch{return []} }
function renderWall(){
  const list=$('#wallList'); const posts=[...getPosts(),...defaultPosts].slice(0,8);
  list.innerHTML=posts.map((p,i)=>`<article class="wall-item" style="animation-delay:${i*.06}s"><span class="wall-icon">${safeText(p.icon)}</span><div class="wall-name">${safeText(p.name)}</div><p class="wall-text">${safeText(p.text)}</p></article>`).join('');
}
renderWall();

$('#submitMessage').addEventListener('click',()=>{
  const text=messageInput.value.trim();
  if(!text){toast('先写下一句想对爸爸说的话吧'); messageInput.focus();return;}
  const publish=$('input[name="publish"]:checked').value;
  const nickname=$('#nicknameInput').value.trim();
  if(publish==='nickname'&&!nickname){toast('请填写昵称，或选择匿名发布');return;}
  state.message=text; state.nickname=nickname;
  localStorage.setItem('zoul_fd_message',text); localStorage.setItem('zoul_fd_nickname',nickname);
  if(!state.messageSubmitted){state.attempts=Math.min(2,state.attempts+1); state.messageSubmitted=true; localStorage.setItem('zoul_fd_submitted','1'); saveAttempts();}
  if(publish!=='private'){
    const posts=getPosts();
    posts.unshift({name:publish==='anonymous'?'匿名小球友':nickname,text,icon:['🏓','💛','✨','🌿','☀️'][Math.floor(Math.random()*5)]});
    localStorage.setItem('zoul_fd_posts',JSON.stringify(posts.slice(0,10)));
  }
  renderWall(); toast('表白已提交，获得 1 次好运机会');
});

// Quiz
let selectedOption=-1;
function renderQuestion(){
  const q=QUESTIONS[state.quizIndex]; selectedOption=-1; $('#nextQuestion').disabled=true; $('#nextQuestion').textContent='选择一个答案';
  $('#questionIndex').textContent=`QUESTION 0${state.quizIndex+1}`; $('#questionTitle').textContent=q.title;
  $('#options').innerHTML=q.options.map((item,i)=>`<button class="option-btn" data-option="${i}">${safeText(item)}</button>`).join('');
  $$('#quizProgress i').forEach((el,i)=>el.classList.toggle('on',i<=state.quizIndex));
  $$('.option-btn').forEach(btn=>btn.addEventListener('click',()=>{
    selectedOption=Number(btn.dataset.option); $$('.option-btn').forEach(b=>b.classList.remove('selected')); btn.classList.add('selected');
    $('#nextQuestion').disabled=false; $('#nextQuestion').textContent=state.quizIndex===QUESTIONS.length-1?'完成问答，领取好运机会':'下一题';
  }));
}
renderQuestion();
$('#nextQuestion').addEventListener('click',()=>{
  if(selectedOption<0) return;
  state.answers[state.quizIndex]=selectedOption;
  if(state.quizIndex<QUESTIONS.length-1){state.quizIndex++;renderQuestion();return;}
  if(!state.quizCompleted){state.attempts=Math.min(2,state.attempts+1);state.quizCompleted=true;localStorage.setItem('zoul_fd_quiz_done','1');saveAttempts();toast('问答完成，再获得 1 次好运机会');}
  go('quizDone');
});

// Wheel
const canvas=$('#wheelCanvas'), ctx=canvas.getContext('2d');
function drawWheel(){
  const size=canvas.width,c=size/2,r=size*.47,seg=2*Math.PI/WHEEL_SEGMENTS.length;
  ctx.clearRect(0,0,size,size);
  for(let i=0;i<WHEEL_SEGMENTS.length;i++){
    const start=-Math.PI/2+i*seg,end=start+seg;
    ctx.beginPath();ctx.moveTo(c,c);ctx.arc(c,c,r,start,end);ctx.closePath();
    ctx.fillStyle=i%2===0?'#d6df21':'#fffdf5';ctx.fill();ctx.lineWidth=4;ctx.strokeStyle='#ffffff';ctx.stroke();
    ctx.save();ctx.translate(c,c);ctx.rotate(start+seg/2);ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillStyle='#26302d';ctx.font='700 27px "PingFang SC","Microsoft YaHei",sans-serif';
    const lines=WHEEL_SEGMENTS[i].label.split('\n');lines.forEach((line,j)=>ctx.fillText(line,r-38,(j-(lines.length-1)/2)*31));ctx.restore();
  }
  ctx.beginPath();ctx.arc(c,c,r,0,Math.PI*2);ctx.lineWidth=13;ctx.strokeStyle='#202725';ctx.stroke();
  ctx.beginPath();ctx.arc(c,c,r-13,0,Math.PI*2);ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.stroke();
}
function updateChance(){ $('#chanceCount').textContent=state.attempts; $('#spinBtn').disabled=state.attempts<=0||state.spinning; $('#spinBtn').textContent=state.attempts>0?'为爸爸转一次好运':'好运机会已用完'; }
function saveAttempts(){localStorage.setItem('zoul_fd_attempts',String(state.attempts));updateChance();}
function getDemoInventory(){try{return JSON.parse(localStorage.getItem('zoul_fd_inventory')||'{}')}catch{return {}}}
function chooseDemoPrize(){
  const inventory=getDemoInventory();
  // 演示抽奖权重：实物奖小概率、电子卡与谢谢参与为主。
  const pool=[
    {type:'physical-ball',weight:3}, {type:'physical-wristband',weight:3},
    {type:'ecard',weight:48}, {type:'none',weight:46}
  ];
  let roll=Math.random()*pool.reduce((a,b)=>a+b.weight,0), picked='none';
  for(const item of pool){roll-=item.weight;if(roll<=0){picked=item.type;break}}
  if(LIMITED_PHYSICAL_PRIZES[picked]){
    const used=Number(inventory[picked]||0), quota=LIMITED_PHYSICAL_PRIZES[picked].quota;
    if(used>=quota) picked=Math.random()<.52?'ecard':'none';
    else {inventory[picked]=used+1;localStorage.setItem('zoul_fd_inventory',JSON.stringify(inventory));}
  }
  return WHEEL_SEGMENTS.find(s=>s.type===picked)||WHEEL_SEGMENTS[2];
}
async function choosePrize(){
  if(!BRAND.apiMode) return chooseDemoPrize();
  // 正式版接口示例：POST /api/fathers-day/draw，由服务端返回 {type, short}
  const res=await fetch('/api/fathers-day/draw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({campaign:'fathers-day'})});
  if(!res.ok) throw new Error('draw api failed');
  return await res.json();
}
function findSegmentIndex(type){const matches=WHEEL_SEGMENTS.map((s,i)=>({s,i})).filter(x=>x.s.type===type);return matches[Math.floor(Math.random()*matches.length)].i}
function renderResult(prize){
  state.lastPrize=prize;const win=prize.type!=='none';
  $('#resultIcon').textContent=prize.type==='none'?'💛':(prize.type==='ecard'?'💌':'🎉');
  $('#resultTitle').textContent=win?'恭喜你！':'谢谢你的认真表达。';
  $('#resultCopy').textContent=win?'这份好运，送给最有“爸气”的他。':'陪伴本身，就是送给爸爸最好的礼物。';
  $('#resultPrize').textContent=prize.short;
  const spark=$('#sparkles');spark.innerHTML='';
  if(win){for(let i=0;i<14;i++){const el=document.createElement('i');el.style.left=`${Math.random()*100}%`;el.style.top=`${30+Math.random()*80}px`;el.style.animationDelay=`${Math.random()*.35}s`;el.style.transform=`rotate(${Math.random()*180}deg)`;spark.appendChild(el)}}
}
$('#spinBtn').addEventListener('click',async()=>{
  if(state.spinning||state.attempts<=0){toast('先完成表白和问答，领取好运机会');return;}
  state.spinning=true;updateChance();
  try{
    const prize=await choosePrize();state.attempts-=1;saveAttempts();
    const target=findSegmentIndex(prize.type), segDeg=360/WHEEL_SEGMENTS.length;
    const rounds=5+Math.floor(Math.random()*3);const targetDeg=360-(target*segDeg+segDeg/2);
    state.rotation+=rounds*360+targetDeg-(state.rotation%360);
    canvas.style.transform=`rotate(${state.rotation}deg)`;
    setTimeout(()=>{state.spinning=false;updateChance();renderResult(prize);go('result')},4100);
  }catch(err){state.spinning=false;updateChance();toast('网络有点忙，请稍后再试');}
});
drawWheel();updateChance();

// Share card renderer
function roundedRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=7){
  const chars=[...text];let line='',lines=[];
  chars.forEach(ch=>{const test=line+ch;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=ch}else line=test});if(line)lines.push(line);
  lines=lines.slice(0,maxLines);lines.forEach((ln,i)=>ctx.fillText(ln,x,y+i*lineHeight));return y+lines.length*lineHeight;
}
function img(src){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src})}
async function generateShareCard(){
  const c=$('#shareCanvas'),x=c.getContext('2d'),W=c.width,H=c.height;
  const [logo,paddle,ball,qr,userPhoto]=await Promise.all([
    img('assets/zoul-logo.png'),img('assets/zoul-paddle.png'),img('assets/zoul-ball.png'),img('assets/qr-placeholder.svg'),state.photoData?img(state.photoData):Promise.resolve(null)
  ]);
  // background
  const grad=x.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#fffdf8');grad.addColorStop(.58,'#fbf8ee');grad.addColorStop(1,'#edf5ee');x.fillStyle=grad;x.fillRect(0,0,W,H);
  x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=3;x.beginPath();x.arc(730,190,240,0,Math.PI*2);x.stroke();x.beginPath();x.arc(40,1040,310,0,Math.PI*2);x.stroke();
  x.fillStyle='rgba(214,223,33,.18)';x.beginPath();x.arc(665,106,22,0,Math.PI*2);x.fill();x.beginPath();x.arc(96,932,15,0,Math.PI*2);x.fill();
  // logo
  if(logo)x.drawImage(logo,64,54,280,108);else{x.fillStyle='#202725';x.font='900 62px Arial';x.fillText('ZOUL',64,118)}
  x.fillStyle='#75807c';x.font='500 22px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('FATHER’S DAY · ZOUL',68,196);
  x.fillStyle='#202725';x.font='800 56px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('“爸气”挥拍',68,276);x.fillStyle='#bac400';x.fillText('爱要大声说',68,344);
  // message container
  roundedRect(x,58,398,634,360,34);x.fillStyle='rgba(255,255,255,.86)';x.fill();x.strokeStyle='rgba(255,255,255,.96)';x.lineWidth=3;x.stroke();
  x.fillStyle='#87918e';x.font='500 23px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('写给爸爸：',92,456);
  const msg=state.message||'爸爸，谢谢你一直以来的陪伴。等有空，我们一起去球场挥几拍。';
  x.fillStyle='#343e3b';x.font='700 35px "PingFang SC","Microsoft YaHei",sans-serif';wrapText(x,msg,92,526,542,58,4);
  x.fillStyle='#bac400';x.font='700 22px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('一拍即合，众乐匹克球',92,716);
  // Optional user photo: private card only
  if(userPhoto){
    x.save();roundedRect(x,485,785,170,170,24);x.clip();const scale=Math.max(170/userPhoto.width,170/userPhoto.height);const dw=userPhoto.width*scale,dh=userPhoto.height*scale;x.drawImage(userPhoto,485+(170-dw)/2,785+(170-dh)/2,dw,dh);x.restore();
  }
  // trajectory
  x.strokeStyle='rgba(186,196,0,.45)';x.lineWidth=4;x.setLineDash([12,14]);x.beginPath();x.moveTo(96,862);x.bezierCurveTo(260,775,356,1010,535,935);x.stroke();x.setLineDash([]);
  if(paddle)x.drawImage(paddle,58,785,150,262);
  if(ball)x.drawImage(ball,296,850,116,116);
  if(qr)x.drawImage(qr,555,966,124,124);
  x.fillStyle='#45504c';x.font='700 21px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText(BRAND.dateText,68,1069);
  x.fillStyle='#78837f';x.font='500 18px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('关注 ZOUL 众乐运动，一起快乐挥拍',68,1101);
  if(userPhoto){x.fillStyle='#78837f';x.font='500 16px "PingFang SC","Microsoft YaHei",sans-serif';x.fillText('家庭照片仅用于个人分享卡',480,976)}
}
$('#downloadCard').addEventListener('click',()=>{
  generateShareCard().then(()=>{
    const a=document.createElement('a');a.href=$('#shareCanvas').toDataURL('image/png');a.download='ZOUL-父亲节专属表白卡.png';a.click();toast('已生成表白卡，可保存或分享');
  });
});

// initial setup
if(state.messageSubmitted) $('#submitMessage').textContent='更新我的表白文字';
