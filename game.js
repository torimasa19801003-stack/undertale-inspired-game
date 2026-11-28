const arena = document.querySelector('#arena');
const heart = document.querySelector('#heart');
const enemy = document.querySelector('#enemy');
const dialogue = document.querySelector('#dialogue');
const hpText = document.querySelector('#hpText');

let hp = 20, heartX = 50, heartY = 50, mode = 'menu';
let bullets = [], warnings = [], keys = {}, enemyHP = 30, turnTimer = 0;
let spawnCooldown = 0;
const warningDuration = 0.65;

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

function createAttack() {
  const side = Math.floor(Math.random() * 4);
  let x, y, vx, vy;
  const speed = 60 + Math.random() * 35;
  if (side === 0) { x = 8; y = Math.random() * 84 + 8; vx = speed; vy = (Math.random()-.5)*speed; }
  if (side === 1) { x = 92; y = Math.random() * 84 + 8; vx = -speed; vy = (Math.random()-.5)*speed; }
  if (side === 2) { x = Math.random()*84+8; y = 10; vx=(Math.random()-.5)*speed; vy=speed; }
  if (side === 3) { x = Math.random()*84+8; y = 88; vx=(Math.random()-.5)*speed; vy=-speed; }

  // Show the exact path briefly so the player can react before the projectile launches.
  const rect = arena.getBoundingClientRect();
  const tx = vx > 0 ? (100-x)/vx : vx < 0 ? (0-x)/vx : Infinity;
  const ty = vy > 0 ? (100-y)/vy : vy < 0 ? (0-y)/vy : Infinity;
  const distance = Math.min(tx > 0 ? tx : Infinity, ty > 0 ? ty : Infinity);
  const endX = clamp(x + vx * distance, 0, 100);
  const endY = clamp(y + vy * distance, 0, 100);
  const dx = (endX-x) * rect.width/100;
  const dy = (endY-y) * rect.height/100;
  const line = document.createElement('div');
  line.setAttribute('aria-hidden', 'true');
  Object.assign(line.style, {
    position:'absolute', zIndex:'4', pointerEvents:'none', left:x+'%', top:y+'%',
    width:Math.hypot(dx,dy)+'px', height:'3px', transformOrigin:'0 50%',
    transform:`rotate(${Math.atan2(dy,dx)}rad)`,
    background:'linear-gradient(90deg, rgba(255,255,255,.05), rgba(255,255,255,.85), rgba(255,255,255,.05))',
    boxShadow:'0 0 7px rgba(255,255,255,.7)', opacity:'0.9'
  });
  arena.appendChild(line);
  warnings.push({line, elapsed:0, x, y, vx, vy, sharp:Math.random() > .55, launched:false});
}

function launchAttack(warning) {
  if (warning.launched) return;
  warning.launched = true;
  const bullet = document.createElement('div');
  bullet.className = 'projectile' + (warning.sharp ? ' sharp' : '');
  bullet.style.left = warning.x + '%'; bullet.style.top = warning.y + '%';
  arena.appendChild(bullet);
  bullets.push({el:bullet,x:warning.x,y:warning.y,vx:warning.vx,vy:warning.vy,warning});
}

function circleHit(b) {
  const dx = b.x - heartX, dy = b.y - heartY;
  return dx*dx + dy*dy < 95;
}

function removeBullet(b, index) {
  b.el.remove();
  bullets.splice(index,1);
  if (b.warning) {
    b.warning.line.remove();
  }
  for (let i=warnings.length-1;i>=0;i--) {
    if (warnings[i] === b.warning) warnings.splice(i,1);
  }
}

function updateBullets(dt) {
  if (mode !== 'dodging') return;
  spawnCooldown -= dt;
  if (spawnCooldown <= 0) {
    createAttack();
    spawnCooldown = 1.0 + Math.random() * 0.6;
  }
  for (let i=warnings.length-1;i>=0;i--) {
    const warning = warnings[i];
    if (!warning.launched) {
      warning.elapsed += dt;
      if (warning.elapsed >= warningDuration) {
        launchAttack(warning);
      }
    }
  }
  for (let i=bullets.length-1;i>=0;i--) {
    const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
    b.el.style.left = b.x + '%'; b.el.style.top = b.y + '%';
    if (circleHit(b)) {
      removeBullet(b,i);
      hp = clamp(hp-3,0,20);
      hpText.textContent = hp+' / 20';
      heart.classList.add('hit');
      setTimeout(()=>heart.classList.remove('hit'),300);
      if (hp <= 0) endGame(false);
      continue;
    }
    if (b.x < -5 || b.x > 105 || b.y < -5 || b.y > 105) {
      removeBullet(b,i);
    }
  }
}

function clearAttacks() {
  bullets.forEach(b=>b.el.remove()); bullets=[];
  warnings.forEach(w=>w.line.remove()); warnings=[];
}

function endGame(won) {
  mode='ended'; clearAttacks();
  if (won) { dialogue.textContent='星屑の狐は、もう攻撃しなくなった。 「また会えるね」'; enemy.style.filter='grayscale(.7) opacity(.55)'; }
  else { dialogue.textContent='暗闘に負けた…… 画面を更新して、もう一度挑戦してみよう。'; }
}

function startDodge(text) {
  if (mode==='ended') return;
  mode='dodging'; dialogue.textContent=text;
  heartX=50; heartY=50; heart.style.left='50%'; heart.style.top='50%';
  turnTimer=5.5; spawnCooldown=.35;
}

function menuAction(action) {
  if (mode==='dodging' || mode==='ended') return;
  if (action==='話す') {
    startDodge('星屑の狐は星を投げてきた！ 光る予測線を見て、矢印キー／WASDで避けよう。');
  } else if (action==='攻撃') {
    enemyHP-=12; enemy.animate([{transform:'translateX(-50%) translateX(-8px)'},{transform:'translateX(-50%) translateX(8px)'},{transform:'translateX(-50%)'}],{duration:220});
    if (enemyHP<=0) { endGame(true); } else { startDodge('敵の攻撃！ 光る線が星の飛ぶ方向だ。軌道を避けよう。'); }
  } else if (action==='癒やす') {
    hp=clamp(hp+7,0,20); hpText.textContent=hp+' / 20'; startDodge('やさしい光に包まれた。 光る予測線を見て敵の攻撃を避けよう！');
  } else if (action==='逃げる') {
    mode='ended'; clearAttacks(); dialogue.textContent='旅人は庭から逃げ出した。 でも、いつかまた来られるはず。';
  }
}

document.querySelectorAll('button').forEach(button => button.addEventListener('click', () => menuAction(button.dataset.action)));

let previous=performance.now();
function loop(now) {
  const dt=Math.min((now-previous)/1000,.035); previous=now;
  moveHeart(dt); updateBullets(dt);
  if (mode==='dodging') {
    turnTimer-=dt;
    if (turnTimer<=0) { mode='menu'; clearAttacks(); dialogue.textContent='星屑の狐は君を見つめている。 次の行動を選んで。'; }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
