const FRUITS = [
  { name: 'APPLE', emoji: '🍎' },
  { name: 'BANANA', emoji: '🍌' },
  { name: 'ORANGE', emoji: '🍊' },
  { name: 'GRAPE', emoji: '🍇' },
  { name: 'WATERMELON', emoji: '🍉' },
  { name: 'STRAWBERRY', emoji: '🍓' }
];
const BOMB_ITEM = { name: 'BOMB', emoji: '💣', isBomb: true };
const BALLOON_COLORS = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#a29bfe', '#fd79a8', '#55efc4'];

let soundEnabled = true;
let activeGameType = 'catch'; // 'catch' | 'pop' | 'spell' | 'memory'

const appContainer = document.getElementById('app-container');
const screens = document.querySelectorAll('.screen');

// Suara Pelafalan Bahasa Inggris
function speakEnglish(text) {
  if (!soundEnabled || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.92;
  u.pitch = 1.15;
  window.speechSynthesis.speak(u);
}

function triggerShake() {
  appContainer.classList.remove('shake');
  void appContainer.offsetWidth;
  appContainer.classList.add('shake');
}

function showScreen(id) {
  screens.forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function stopAllGames() {
  stopCatchGame();
  stopPopGame();
}

// Tombol Global & Navigasi
document.getElementById('btn-sound').addEventListener('click', (e) => {
  soundEnabled = !soundEnabled;
  e.target.textContent = soundEnabled ? '🔊' : '🔇';
});
document.getElementById('btn-help').addEventListener('click', () => {
  document.getElementById('modal-help').classList.remove('hidden');
});
document.getElementById('btn-close-help').addEventListener('click', () => {
  document.getElementById('modal-help').classList.add('hidden');
});

document.querySelectorAll('.btn-back').forEach(btn => {
  btn.addEventListener('click', () => {
    stopAllGames();
    showScreen(btn.dataset.target);
  });
});

document.getElementById('btn-learn').addEventListener('click', () => {
  const grid = document.getElementById('fruit-cards-grid');
  grid.innerHTML = '';
  FRUITS.forEach(f => {
    const card = document.createElement('div');
    card.className = 'fruit-card';
    card.innerHTML = `<div class="emoji">${f.emoji}</div><div class="name">${f.name}</div>`;
    card.addEventListener('click', () => speakEnglish(f.name));
    grid.appendChild(card);
  });
  showScreen('screen-learn');
});

// Buka Masing-Masing dari 4 Game
document.getElementById('open-catch').addEventListener('click', startCatchGame);
document.getElementById('open-pop').addEventListener('click', startPopGame);
document.getElementById('open-spell').addEventListener('click', startSpellGame);
document.getElementById('open-memory').addEventListener('click', startMemoryGame);

document.getElementById('btn-replay').addEventListener('click', () => {
  if (activeGameType === 'catch') startCatchGame();
  else if (activeGameType === 'pop') startPopGame();
  else if (activeGameType === 'spell') startSpellGame();
  else if (activeGameType === 'memory') startMemoryGame();
});

function showGameOver(finalScoreValue, title = 'Great Job! 🎉') {
  stopAllGames();
  document.getElementById('gameover-title').textContent = title;
  document.getElementById('final-score').textContent = finalScoreValue;
  const stars = finalScoreValue >= 100 ? '⭐⭐⭐' : finalScoreValue >= 40 ? '⭐⭐' : '⭐';
  document.getElementById('star-rating').textContent = stars;
  speakEnglish('Awesome job!');
  showScreen('screen-gameover');
}

/* =========================================================
   GAME 1: FRUIT CATCH (LISTEN & CATCH + BOM)
   ========================================================= */
let catchScore = 0, catchLives = 3, catchTarget = FRUITS[0];
let catchPlaying = false, catchPaused = false;
let catchSpawnTimer = null, catchAnimId = null, catchItems = [];

const catchArea = document.getElementById('catch-area');
const basket = document.getElementById('basket');
const catchFeedback = document.getElementById('catch-feedback');

document.getElementById('btn-repeat-catch').addEventListener('click', () => {
  speakEnglish(`Catch the ${catchTarget.name}!`);
});
document.getElementById('btn-pause-catch').addEventListener('click', (e) => {
  catchPaused = !catchPaused;
  e.target.textContent = catchPaused ? '▶️' : '⏸️';
});

function moveBasket(clientX) {
  if (!catchPlaying || catchPaused) return;
  const rect = catchArea.getBoundingClientRect();
  let x = clientX - rect.left;
  const half = basket.offsetWidth / 2;
  x = Math.max(half, Math.min(rect.width - half, x));
  basket.style.left = `${x}px`;
}
catchArea.addEventListener('mousemove', (e) => moveBasket(e.clientX));
catchArea.addEventListener('touchmove', (e) => {
  e.preventDefault();
  moveBasket(e.touches[0].clientX);
}, { passive: false });

function pickNextCatchTarget() {
  let next;
  do {
    next = FRUITS[Math.floor(Math.random() * FRUITS.length)];
  } while (next.name === catchTarget.name);
  catchTarget = next;
  document.getElementById('catch-target-name').textContent = catchTarget.name;
  document.getElementById('catch-target-emoji').textContent = catchTarget.emoji;
  speakEnglish(`Catch the ${catchTarget.name}!`);
}

function showCatchFeedback(text, type) {
  catchFeedback.textContent = text;
  catchFeedback.className = `floating-feedback show ${type}`;
  clearTimeout(catchFeedback.t);
  catchFeedback.t = setTimeout(() => catchFeedback.classList.remove('show'), 900);
}

function startCatchGame() {
  activeGameType = 'catch';
  catchScore = 0;
  catchLives = 3;
  catchPlaying = true;
  catchPaused = false;
  document.getElementById('btn-pause-catch').textContent = '⏸️';
  updateCatchHUD();
  clearCatchItems();
  showScreen('screen-catch');
  pickNextCatchTarget();

  catchSpawnTimer = setInterval(() => {
    if (!catchPlaying || catchPaused) return;
    const r = Math.random();
    const data = r < 0.22 ? BOMB_ITEM : r < 0.62 ? catchTarget : FRUITS[Math.floor(Math.random() * FRUITS.length)];
    const el = document.createElement('div');
    el.className = 'falling-item';
    el.textContent = data.emoji;
    const x = Math.max(20, Math.random() * (catchArea.clientWidth - 65));
    el.style.left = `${x}px`;
    el.style.top = `-55px`;
    catchArea.appendChild(el);
    catchItems.push({ el, data, y: -55, speed: 2.5 + Math.random() * 1.4 });
  }, 1450);

  catchAnimId = requestAnimationFrame(loopCatchGame);
}

function stopCatchGame() {
  catchPlaying = false;
  clearInterval(catchSpawnTimer);
  cancelAnimationFrame(catchAnimId);
  clearCatchItems();
}

function clearCatchItems() {
  catchItems.forEach(i => i.el.remove());
  catchItems = [];
}

function updateCatchHUD() {
  document.getElementById('catch-score').textContent = catchScore;
  document.getElementById('catch-lives').textContent = '❤️'.repeat(Math.max(0, catchLives));
}

function loopCatchGame() {
  if (!catchPlaying) return;
  if (!catchPaused) {
    const bRect = basket.getBoundingClientRect();
    const h = catchArea.clientHeight;
    for (let i = catchItems.length - 1; i >= 0; i--) {
      const item = catchItems[i];
      item.y += item.speed;
      item.el.style.top = `${item.y}px`;
      const iRect = item.el.getBoundingClientRect();

      const hit = iRect.bottom >= bRect.top + 15 && iRect.top <= bRect.bottom &&
                  iRect.right >= bRect.left + 10 && iRect.left <= bRect.right - 10;
      if (hit) {
        if (item.data.isBomb) {
          catchScore = Math.max(0, catchScore - 25);
          catchLives--;
          triggerShake();
          showCatchFeedback('💥 BOOM! -25', 'bad');
          speakEnglish('Oh no! A bomb!');
        } else if (item.data.name === catchTarget.name) {
          catchScore += 20;
          showCatchFeedback(`✅ ${item.data.name}! +20`, 'good');
          pickNextCatchTarget();
        } else {
          catchScore = Math.max(0, catchScore - 10);
          triggerShake();
          showCatchFeedback(`❌ ${item.data.name}! -10`, 'bad');
          speakEnglish(`Oops! Catch the ${catchTarget.name}!`);
        }
        updateCatchHUD();
        item.el.remove();
        catchItems.splice(i, 1);
        if (catchLives <= 0) { showGameOver(catchScore); return; }
        continue;
      }

      if (item.y > h) {
        if (!item.data.isBomb && item.data.name === catchTarget.name) {
          catchLives--;
          updateCatchHUD();
          if (catchLives <= 0) { showGameOver(catchScore); return; }
        }
        item.el.remove();
        catchItems.splice(i, 1);
      }
    }
  }
  catchAnimId = requestAnimationFrame(loopCatchGame);
}

/* =========================================================
   GAME 2: FRUIT POP (TEBAK BALON BUAH)
   ========================================================= */
let popScore = 0, popLives = 3, popTarget = FRUITS[0];
let popPlaying = false, popSpawnTimer = null, popAnimId = null, popBalloons = [];

const popArea = document.getElementById('pop-area');
const popFeedback = document.getElementById('pop-feedback');

document.getElementById('btn-repeat-pop').addEventListener('click', () => {
  speakEnglish(`Pop the ${popTarget.name}!`);
});

function pickNextPopTarget() {
  let next;
  do {
    next = FRUITS[Math.floor(Math.random() * FRUITS.length)];
  } while (next.name === popTarget.name);
  popTarget = next;
  document.getElementById('pop-target-word').textContent = popTarget.name;
  speakEnglish(`Pop the ${popTarget.name}!`);
}

function showPopFeedback(text, type) {
  popFeedback.textContent = text;
  popFeedback.className = `floating-feedback show ${type}`;
  clearTimeout(popFeedback.t);
  popFeedback.t = setTimeout(() => popFeedback.classList.remove('show'), 850);
}

function startPopGame() {
  activeGameType = 'pop';
  popScore = 0;
  popLives = 3;
  popPlaying = true;
  updatePopHUD();
  clearPopBalloons();
  showScreen('screen-pop');
  pickNextPopTarget();

  popSpawnTimer = setInterval(() => {
    if (!popPlaying) return;
    const isTarget = Math.random() < 0.45;
    const data = isTarget ? popTarget : FRUITS[Math.floor(Math.random() * FRUITS.length)];
    const el = document.createElement('div');
    el.className = 'balloon-item';
    el.textContent = data.emoji;
    el.style.background = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    const x = Math.max(20, Math.random() * (popArea.clientWidth - 110));
    const startY = popArea.clientHeight + 20;
    el.style.left = `${x}px`;
    el.style.top = `${startY}px`;

    const balloonObj = { el, data, y: startY, speed: 1.8 + Math.random() * 1.2 };
    el.addEventListener('pointerdown', () => {
      if (!popPlaying) return;
      if (data.name === popTarget.name) {
        popScore += 15;
        showPopFeedback(`🎈 POP! ${data.name} +15`, 'good');
        pickNextPopTarget();
      } else {
        popScore = Math.max(0, popScore - 5);
        popLives--;
        triggerShake();
        showPopFeedback(`❌ That is ${data.name}!`, 'bad');
        speakEnglish(`That is ${data.name}. Find ${popTarget.name}!`);
      }
      updatePopHUD();
      el.remove();
      popBalloons = popBalloons.filter(b => b !== balloonObj);
      if (popLives <= 0) showGameOver(popScore);
    });

    popArea.appendChild(el);
    popBalloons.push(balloonObj);
  }, 1250);

  popAnimId = requestAnimationFrame(loopPopGame);
}

function stopPopGame() {
  popPlaying = false;
  clearInterval(popSpawnTimer);
  cancelAnimationFrame(popAnimId);
  clearPopBalloons();
}

function clearPopBalloons() {
  popBalloons.forEach(b => b.el.remove());
  popBalloons = [];
}

function updatePopHUD() {
  document.getElementById('pop-score').textContent = popScore;
  document.getElementById('pop-lives').textContent = '❤️'.repeat(Math.max(0, popLives));
}

function loopPopGame() {
  if (!popPlaying) return;
  for (let i = popBalloons.length - 1; i >= 0; i--) {
    const b = popBalloons[i];
    b.y -= b.speed;
    b.el.style.top = `${b.y}px`;
    if (b.y < -120) {
      b.el.remove();
      popBalloons.splice(i, 1);
    }
  }
  popAnimId = requestAnimationFrame(loopPopGame);
}

/* =========================================================
   GAME 3: FRUIT SPELL (SUSUN HURUF BAHASA INGGRIS)
   ========================================================= */
let spellScore = 0, spellIndex = 0, spellOrder = [], currentGuess = [];

function startSpellGame() {
  activeGameType = 'spell';
  spellScore = 0;
  spellIndex = 0;
  spellOrder = [...FRUITS].sort(() => Math.random() - 0.5);
  document.getElementById('spell-score').textContent = spellScore;
  showScreen('screen-spell');
  loadSpellRound();
}

function loadSpellRound() {
  if (spellIndex >= spellOrder.length) {
    showGameOver(spellScore, 'Spelling Master! 🏆');
    return;
  }
  const fruit = spellOrder[spellIndex];
  currentGuess = [];
  document.getElementById('spell-emoji').textContent = fruit.emoji;
  speakEnglish(fruit.name);

  const slotsEl = document.getElementById('spell-slots');
  const lettersEl = document.getElementById('spell-letters');
  slotsEl.innerHTML = '';
  lettersEl.innerHTML = '';

  for (let i = 0; i < fruit.name.length; i++) {
    const slot = document.createElement('div');
    slot.className = 'letter-slot';
    slotsEl.appendChild(slot);
  }

  const scrambled = fruit.name.split('').sort(() => Math.random() - 0.5);
  scrambled.forEach((char) => {
    const btn = document.createElement('button');
    btn.className = 'letter-tile';
    btn.textContent = char;
    btn.addEventListener('click', () => {
      if (currentGuess.length >= fruit.name.length) return;
      btn.disabled = true;
      currentGuess.push(char);
      const slots = slotsEl.querySelectorAll('.letter-slot');
      slots[currentGuess.length - 1].textContent = char;
      slots[currentGuess.length - 1].classList.add('filled');

      if (currentGuess.length === fruit.name.length) {
        const word = currentGuess.join('');
        if (word === fruit.name) {
          spellScore += 20;
          document.getElementById('spell-score').textContent = spellScore;
          speakEnglish(`Correct! ${fruit.name}!`);
          setTimeout(() => {
            spellIndex++;
            loadSpellRound();
          }, 1100);
        } else {
          triggerShake();
          speakEnglish('Try again!');
          setTimeout(loadSpellRound, 800);
        }
      }
    });
    lettersEl.appendChild(btn);
  });
}

document.getElementById('btn-spell-hint').addEventListener('click', () => {
  if (spellOrder[spellIndex]) speakEnglish(spellOrder[spellIndex].name);
});
document.getElementById('btn-spell-clear').addEventListener('click', loadSpellRound);

/* =========================================================
   GAME 4: MEMORY MATCH (COCOKKAN GAMBAR & KATA)
   ========================================================= */
let flippedCards = [], matchedPairs = 0, memoryLock = false;

function startMemoryGame() {
  activeGameType = 'memory';
  flippedCards = [];
  matchedPairs = 0;
  memoryLock = false;
  document.getElementById('memory-pairs').textContent = '0';
  showScreen('screen-memory');

  // Buat 12 kartu (6 gambar buah + 6 tulisan nama buah)
  const deck = [];
  FRUITS.forEach(f => {
    deck.push({ pairId: f.name, display: f.emoji, isEmoji: true });
    deck.push({ pairId: f.name, display: f.name, isEmoji: false });
  });
  deck.sort(() => Math.random() - 0.5);

  const grid = document.getElementById('memory-grid');
  grid.innerHTML = '';

  deck.forEach(item => {
    const card = document.createElement('div');
    card.className = 'mem-card';
    card.textContent = '❓';

    card.addEventListener('click', () => {
      if (memoryLock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
      card.classList.add('flipped');
      if (item.isEmoji) card.classList.add('is-emoji');
      card.textContent = item.display;
      speakEnglish(item.pairId);

      flippedCards.push({ card, item });

      if (flippedCards.length === 2) {
        memoryLock = true;
        const [first, second] = flippedCards;
        if (first.item.pairId === second.item.pairId) {
          first.card.classList.add('matched');
          second.card.classList.add('matched');
          matchedPairs++;
          document.getElementById('memory-pairs').textContent = matchedPairs;
          flippedCards = [];
          memoryLock = false;
          if (matchedPairs === FRUITS.length) {
            setTimeout(() => showGameOver(120, 'Memory Champion! 🧠'), 800);
          }
        } else {
          setTimeout(() => {
            first.card.classList.remove('flipped', 'is-emoji');
            second.card.classList.remove('flipped', 'is-emoji');
            first.card.textContent = '❓';
            second.card.textContent = '❓';
            flippedCards = [];
            memoryLock = false;
          }, 850);
        }
      }
    });

    grid.appendChild(card);
  });
}