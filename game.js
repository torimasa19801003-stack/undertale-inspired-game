const arena = document.querySelector('#arena');
const heart = document.querySelector('#heart');
const enemy = document.querySelector('#enemy');
const dialogue = document.querySelector('#dialogue');
const hpText = document.querySelector('#hpText');

let hp = 20, heartX = 50, heartY = 50, mode = 'menu';
let bullets = [], keys = {}, enemyHP = 30, turnTimer = 0;

window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function moveHeart(dt) {
  if (mode !== 'dodging') return;
  const speed = 52;
  if (keys.arrowleft || keys.a) heartX -= speed * dt;
  if (keys.arrowright || keys.d) heartX += speed * dt;
  if (keys.arrowup || keys.w) heartY -= speed * dt;
  if (keys.arrowdown || keys.s) heartY += speed * dt;
  heartX = clamp(heartX, 9, 91); heartY = clamp(heartY, 12, 88);
  heart.style.left = heartX + '%'; heart.style.top = heartY + '%';
}

function addBullet() {
  const bullet = document.createElement('div');
  bullet.className = 'projectile' + (Math.random() > .55 ? ' sharp' : '');
  const side = Math.floor(Math.random() * 4);
  let x, y, vx, vy;
  const speed = 60 + Math.random() * 35;
  if (side === 0) { x = 8; y = Math.random() * 84 + 8; vx = speed; vy = (Math.random()-.5)*speed; }
  if (side === 1) { x = 92; y = Math.random() * 84 + 8; vx = -speed; vy = (Math.random()-.5)*speed; }
  if (side === 2) { x = Math.random()*84+8; y = 10; vx=(Math.random()-.5)*speed; vy=speed; }
  if (side === 3) { x = Math.random()*84+8; y = 88; vx=(Math.random()-.5)*speed; vy=-speed; }
  bullet.style.left = x + '%'; bullet.style.top = y + '%'; arena.appendChild(bullet);
  bullets.push({el:bullet,x,y,vx,vy});
}

function circleHit(b) {
  const dx = b.x - heartX, dy = b.y - heartY;
  return dx*dx + dy*dy < 95;
}

function updateBullets(dt) {
  if (mode !== 'dodging') return;
  if (Math.random() < dt * 2.8) addBullet();
  for (let i=bullets.length-1;i>=0;i--) {
    const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
    b.el.style.left = b.x + '%'; b.el.style.top = b.y + '%';
    if (circleHit(b)) {
      b.el.remove(); bullets.splice(i,1); hp = clamp(hp-3,0,20); hpText.textContent = hp+' / 20'; heart.classList.add('hit'); setTimeout(()=>heart.classList.remove('hit'),300);
      if (hp <= 0) endGame(false); continue;
    }
    if (b.x < -5 || b.x > 105 || b.y < -5 || b.y > 105) { b.el.remove(); bullets.splice(i,1); }
  }
}

function endGame(won) {
  mode='ended'; bullets.forEach(b=>b.el.remove()); bullets=[];
  if (won) { dialogue.textContent='星屑の狐は、もう攻撃しなくなった。 「また会えるね」'; enemy.style.filter='grayscale(.7) opacity(.55)'; }
  else { dialogue.textContent='暗闘に負けた…… 画面を更新して、もう一度挑戦してみよう。'; }
}

function startDodge(text) {
  if (mode==='ended') return;
  mode='dodging'; dialogue.textContent=text;
  heartX=50; heartY=50; heart.style.left='50%'; heart.style.top='50%';
  turnTimer=5.5;
}

function clearBullets() { bullets.forEach(b=>b.el.remove()); bullets=[]; }

function menuAction(action) {
  if (mode==='dodging' || mode==='ended') return;
  if (action==='話す') {
    startDodge('星屑の狐は星を投げてきた！ 矢印キー／WASDで避けよう。');
  } else if (action==='攻撃') {
    enemyHP-=12; enemy.animate([{transform:'translateX(-50%) translateX(-8px)'},{transform:'translateX(-50%) translateX(8px)'},{transform:'translateX(-50%)'}],{duration:220});
    if (enemyHP<=0) { endGame(true); } else { startDodge('敵の攻撃！ 星の軌道に注意して避けよう。'); }
  } else if (action==='癒やす') {
    hp=clamp(hp+7,0,20); hpText.textContent=hp+' / 20'; startDodge('やさしい光に包まれた。 敵も攻撃してくる！');
  } else if (action==='逃げる') {
    mode='ended'; clearBullets(); dialogue.textContent='旅人は庭から逃げ出した。 でも、いつかまた来られるはず。';
  }
}

document.querySelectorAll('button').forEach(button => button.addEventListener('click', () => menuAction(button.dataset.action)));

let previous=performance.now();
function loop(now) {
  const dt=Math.min((now-previous)/1000,.035); previous=now;
  moveHeart(dt); updateBullets(dt);
  if (mode==='dodging') {
    turnTimer-=dt;
    if (turnTimer<=0) { mode='menu'; clearBullets(); dialogue.textContent='星屑の狐は君を見つめている。 次の行動を選んで。'; }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
