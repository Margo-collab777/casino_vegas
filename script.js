// ============ STATE ============
let state = {
    name: '',
    money: 0,
    chips: 0,
    totalGames: 0,
    totalWins: 0,
    history: []
};

// ============ INIT ============
function init() {
    const saved = localStorage.getItem('margoVegasState');
    if (saved) {
        state = JSON.parse(saved);
        document.getElementById('registerModal').classList.add('hidden');
        document.getElementById('mainApp').classList.remove('hidden');
        updateUI();
    }
    lucide.createIcons();
    setupRouletteGrid();
    setupExchangePreviews();
}

// ============ SAVE / LOAD ============
function saveState() {
    localStorage.setItem('margoVegasState', JSON.stringify(state));
}

// ============ UI UPDATE ============
function updateUI() {
    document.getElementById('headerBalance').textContent = state.money.toLocaleString('uk-UA');
    document.getElementById('headerChips').textContent = state.chips.toLocaleString('uk-UA');
    document.getElementById('headerName').textContent = state.name;
    
    document.getElementById('lobbyBalance').textContent = state.money.toLocaleString('uk-UA') + ' грн';
    document.getElementById('lobbyChips').textContent = state.chips.toLocaleString('uk-UA');
    document.getElementById('lobbyGames').textContent = state.totalGames;
    document.getElementById('lobbyWins').textContent = state.totalWins;
    
    document.getElementById('exchangeMoney').textContent = state.money.toLocaleString('uk-UA');
    document.getElementById('exchangeChips').textContent = state.chips.toLocaleString('uk-UA');
    
    updateHistory();
    saveState();
}

function updateHistory() {
    const container = document.getElementById('lobbyHistory');
    if (state.history.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-sm text-center py-4">Ще не було ігор. Почніть грати!</p>';
        return;
    }
    container.innerHTML = state.history.slice(-20).reverse().map(h => `
        <div class="flex items-center justify-between bg-casino-darker rounded-lg px-3 py-2">
            <div class="flex items-center gap-2">
                <span>${h.icon}</span>
                <span class="text-sm text-gray-300">${h.game}</span>
            </div>
            <span class="text-sm font-bold ${h.win > 0 ? 'text-green-400' : 'text-red-400'}">
                ${h.win > 0 ? '+' : ''}${h.win} фішок
            </span>
        </div>
    `).join('');
}

// ============ REGISTRATION ============
document.getElementById('registerForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    
    if (!name) return;
    
    state.name = name;
    state.money = 5000; // Bonus 5000 грн
    state.chips = 0;
    state.totalGames = 0;
    state.totalWins = 0;
    state.history = [];
    
    document.getElementById('registerModal').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    
    updateUI();
    showToast('🎉 Бонус 5000 грн зараховано!', 'success');
    launchConfetti();
});

// ============ NAVIGATION ============
function showSection(section) {
    document.querySelectorAll('[id^="section-"]').forEach(s => s.classList.add('hidden'));
    document.getElementById('section-' + section).classList.remove('hidden');
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('border-casino-gold', 'text-casino-gold');
        btn.classList.add('border-transparent', 'text-gray-400');
    });
    const activeBtn = document.querySelector(`[data-nav="${section}"]`);
    if (activeBtn) {
        activeBtn.classList.add('border-casino-gold', 'text-casino-gold');
        activeBtn.classList.remove('border-transparent', 'text-gray-400');
    }
    updateUI();
}

// ============ TOAST ============
function showToast(msg, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);
}

// ============ CONFETTI ============
function launchConfetti() {
    const colors = ['#d4a843', '#f0d078', '#c0392b', '#27ae60', '#2980b9', '#8e44ad', '#fff'];
    for (let i = 0; i < 40; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.top = Math.random() * 50 + 50 + 'vh';
        piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
        piece.style.animationDuration = (1 + Math.random()) + 's';
        piece.style.animationDelay = Math.random() * 0.5 + 's';
        document.body.appendChild(piece);
        setTimeout(() => piece.remove(), 2500);
    }
}

// ============ ROULETTE ============
const RED_NUMBERS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
let rouletteSelectedChip = 1;
let rouletteBets = []; // { type, value, amount, payout }
let rouletteSpinning = false;
let lastRouletteNumbers = [];

function setupRouletteGrid() {
    const grid = document.getElementById('rouletteGrid');
    // 3 columns, 12 rows
    // Numbers arranged: row 1 = 3,6,9,...,36; row 2 = 2,5,8,...,35; row 3 = 1,4,7,...,34
    let html = '';
    for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 3; col++) {
            const num = (row + 1) * 3 - col;
            const isRed = RED_NUMBERS.includes(num);
            const colorClass = isRed ? 'roulette-number-red' : 'roulette-number-black';
            html += `<div onclick="placeRouletteBet('${num}', 35)" class="bet-table-cell ${colorClass}">${num}</div>`;
        }
    }
    grid.innerHTML = html;
}

function selectRouletteChip(value) {
    rouletteSelectedChip = value;
    document.getElementById('selectedChipDisplay').textContent = `Обрано фішку: ${value}`;
    document.querySelectorAll('.chip').forEach(c => c.style.transform = '');
    event.target.style.transform = 'scale(1.2)';
}

function placeRouletteBet(type, payout) {
    if (rouletteSpinning) return;
    if (state.chips < rouletteSelectedChip) {
        showToast('Недостатньо фішок! Обміняйте гроші.', 'error');
        return;
    }
    
    state.chips -= rouletteSelectedChip;
    
    const existing = rouletteBets.find(b => b.type === type);
    if (existing) {
        existing.amount += rouletteSelectedChip;
    } else {
        rouletteBets.push({ type, payout, amount: rouletteSelectedChip });
    }
    
    updateRouletteBetDisplay();
    updateUI();
}

function updateRouletteBetDisplay() {
    const total = rouletteBets.reduce((sum, b) => sum + b.amount, 0);
    document.getElementById('rouletteCurrentBet').textContent = total + ' фішок';
}

function clearRouletteBets() {
    const refund = rouletteBets.reduce((sum, b) => sum + b.amount, 0);
    state.chips += refund;
    rouletteBets = [];
    updateRouletteBetDisplay();
    updateUI();
    showToast('Ставки очищено', 'info');
}

function spinRoulette() {
    if (rouletteSpinning) return;
    if (rouletteBets.length === 0) {
        showToast('Зробіть ставку!', 'error');
        return;
    }
    
    rouletteSpinning = true;
    document.getElementById('rouletteSpinBtn').disabled = true;
    document.getElementById('rouletteSpinBtn').textContent = '⏳ Крутиться...';
    
    const result = Math.floor(Math.random() * 37); // 0-36
    const isRed = RED_NUMBERS.includes(result);
    const color = result === 0 ? 'green' : (isRed ? 'red' : 'black');
    
    // Spin animation
    const wheel = document.getElementById('rouletteWheel');
    const segmentAngle = 360 / 37;
    const targetAngle = 360 * 5 + (360 - result * segmentAngle); // 5 full rotations + target
    wheel.style.transform = `rotate(${targetAngle}deg)`;
    
    setTimeout(() => {
        wheel.style.transform = 'rotate(0deg)';
        wheel.style.transition = 'none';
        
        const resultEl = document.getElementById('rouletteResult');
        resultEl.textContent = result;
        resultEl.style.color = color === 'red' ? '#c0392b' : (color === 'green' ? '#27ae60' : '#333');
        
        setTimeout(() => {
            wheel.style.transition = 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)';
        }, 50);
        
        // Calculate winnings
        let totalWin = 0;
        rouletteBets.forEach(bet => {
            let won = false;
            const betType = bet.type;
            
            if (betType === String(result)) {
                won = true;
            } else if (betType === 'red' && color === 'red') {
                won = true;
            } else if (betType === 'black' && color === 'black') {
                won = true;
            } else if (betType === 'even' && result > 0 && result % 2 === 0) {
                won = true;
            } else if (betType === 'odd' && result > 0 && result % 2 === 1) {
                won = true;
            } else if (betType === '1-18' && result >= 1 && result <= 18) {
                won = true;
            } else if (betType === '19-36' && result >= 19 && result <= 36) {
                won = true;
            } else if (betType === '1-12' && result >= 1 && result <= 12) {
                won = true;
            } else if (betType === '13-24' && result >= 13 && result <= 24) {
                won = true;
            } else if (betType === '25-36' && result >= 25 && result <= 36) {
                won = true;
            }
            
            if (won) {
                totalWin += bet.amount * bet.payout + bet.amount;
            }
        });
        
        state.chips += totalWin;
        const netWin = totalWin - rouletteBets.reduce((s, b) => s + b.amount, 0);
        
        state.totalGames++;
        if (netWin > 0) state.totalWins++;
        state.history.push({
            game: 'Рулетка',
            icon: '🎡',
            win: netWin,
            result: result,
            color: color
        });
        
        // Last numbers
        lastRouletteNumbers.unshift({ number: result, color });
        if (lastRouletteNumbers.length > 10) lastRouletteNumbers.pop();
        
        const lastNumsContainer = document.getElementById('rouletteLastNumbers');
        lastNumsContainer.innerHTML = lastRouletteNumbers.map(n => {
            const bgClass = n.color === 'red' ? 'bg-red-700' : (n.color === 'green' ? 'bg-green-600' : 'bg-gray-800');
            return `<div class="w-8 h-8 ${bgClass} rounded-full flex items-center justify-center text-xs font-bold text-white">${n.number}</div>`;
        }).join('');
        
        if (netWin > 0) {
            showToast(`🎉 Випало ${result} ${color === 'red' ? '🔴' : color === 'green' ? '🟢' : '⚫'} — Ви виграли ${totalWin} фішок!`, 'success');
            launchConfetti();
        } else {
            showToast(`Випало ${result} ${color === 'red' ? '🔴' : color === 'green' ? '🟢' : '⚫'} — Ви програли`, 'error');
        }
        
        rouletteBets = [];
        updateRouletteBetDisplay();
        updateUI();
        
        rouletteSpinning = false;
        document.getElementById('rouletteSpinBtn').disabled = false;
        document.getElementById('rouletteSpinBtn').textContent = '🎡 Крутити';
    }, 4200);
}

// ============ SLOTS ============
const SLOT_SYMBOLS = ['🍒', '🍋', '🍊', '🔔', '⭐', '🍇', '💎', '7️⃣'];
const SLOT_PAYOUTS = {
    '💎': 50, '7️⃣': 30, '🍒': 20, '🔔': 15,
    '⭐': 10, '🍋': 8, '🍊': 5, '🍇': 3
};

let slotBet = 10;
let slotSpinning = false;

function changeSlotBet(delta) {
    slotBet = Math.max(10, Math.min(state.chips, slotBet + delta));
    document.getElementById('slotBetAmount').textContent = slotBet;
}

function spinSlots() {
    if (slotSpinning) return;
    if (state.chips < slotBet) {
        showToast('Недостатньо фішок!', 'error');
        return;
    }
    
    slotSpinning = true;
    state.chips -= slotBet;
    document.getElementById('slotSpinBtn').disabled = true;
    document.getElementById('slotSpinBtn').textContent = '⏳ Крутиться...';
    document.getElementById('slotWinLine').classList.add('hidden');
    
    // Determine results first (with some weighting)
    const weights = [15, 15, 15, 10, 10, 8, 3, 2]; // Lower for rarer symbols
    function weightedRandom() {
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        for (let i = 0; i < SLOT_SYMBOLS.length; i++) {
            r -= weights[i];
            if (r <= 0) return SLOT_SYMBOLS[i];
        }
        return SLOT_SYMBOLS[0];
    }
    
    const results = [weightedRandom(), weightedRandom(), weightedRandom()];
    
    // Animate reels
    const reelDurations = [1000, 1500, 2000];
    const reelElements = [
        document.getElementById('slotReel1'),
        document.getElementById('slotReel2'),
        document.getElementById('slotReel3')
    ];
    
    reelElements.forEach((reel, i) => {
        let spins = 0;
        const maxSpins = 10 + i * 5;
        const interval = setInterval(() => {
            const randomSymbol = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
            reel.innerHTML = `<div class="slot-symbol">${randomSymbol}</div>`;
            spins++;
            if (spins >= maxSpins) {
                clearInterval(interval);
                reel.innerHTML = `<div class="slot-symbol">${results[i]}</div>`;
                
                if (i === 2) {
                    // All reels stopped
                    setTimeout(() => calculateSlotWin(results), 200);
                }
            }
        }, 80);
    });
    
    updateUI();
}

function calculateSlotWin(results) {
    let winAmount = 0;
    let winText = '';
    
    // Three of a kind
    if (results[0] === results[1] && results[1] === results[2]) {
        const multiplier = SLOT_PAYOUTS[results[0]] || 5;
        winAmount = slotBet * multiplier;
        winText = `🎉 ${results.join('')} — ×${multiplier}! Виграш: ${winAmount} фішок!`;
    }
    // Two of a kind
    else if (results[0] === results[1] || results[1] === results[2] || results[0] === results[2]) {
        winAmount = slotBet * 2;
        winText = `✨ Два однакових! Виграш: ${winAmount} фішок`;
    }
    
    if (winAmount > 0) {
        state.chips += winAmount;
        const netWin = winAmount - slotBet;
        state.totalWins++;
        state.history.push({ game: 'Слоти', icon: '🎰', win: netWin });
        
        const winLine = document.getElementById('slotWinLine');
        winLine.textContent = winText;
        winLine.classList.remove('hidden');
        
        if (results[0] === results[1] && results[1] === results[2]) {
            launchConfetti();
        }
        showToast(winText, 'success');
    } else {
        state.history.push({ game: 'Слоти', icon: '🎰', win: -slotBet });
        showToast('Немає виграшної комбінації 😔', 'error');
    }
    
    state.totalGames++;
    updateUI();
    
    slotSpinning = false;
    document.getElementById('slotSpinBtn').disabled = false;
    document.getElementById('slotSpinBtn').textContent = '🎰 Крутити!';
}

// ============ BLACKJACK ============
const BJ_SUITS = ['♠', '♥', '♦', '♣'];
const BJ_VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
let bjDeck = [];
let bjPlayerHand = [];
let bjDealerHand = [];
let bjBet = 10;
let bjGameActive = false;

function changeBjBet(delta) {
    bjBet = Math.max(10, Math.min(state.chips, bjBet + delta));
    document.getElementById('bjBetAmount').textContent = bjBet;
}

function createDeck() {
    bjDeck = [];
    for (let d = 0; d < 6; d++) { // 6 decks
        for (const suit of BJ_SUITS) {
            for (const value of BJ_VALUES) {
                bjDeck.push({ suit, value });
            }
        }
    }
    // Shuffle
    for (let i = bjDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bjDeck[i], bjDeck[j]] = [bjDeck[j], bjDeck[i]];
    }
}

function cardValue(hand) {
    let total = 0;
    let aces = 0;
    for (const card of hand) {
        if (card.value === 'A') {
            aces++;
            total += 11;
        } else if (['J', 'Q', 'K'].includes(card.value)) {
            total += 10;
        } else {
            total += parseInt(card.value);
        }
    }
    while (total > 21 && aces > 0) {
        total -= 10;
        aces--;
    }
    return total;
}

function renderCard(card, hidden = false) {
    if (hidden) {
        return `<div class="playing-card card-back"><span class="text-2xl">🂠</span></div>`;
    }
    const isRed = card.suit === '♥' || card.suit === '♦';
    const colorClass = isRed ? 'card-red' : 'card-black';
    return `<div class="playing-card ${colorClass}">
        <span class="text-lg font-bold">${card.value}</span>
        <span class="text-xl">${card.suit}</span>
    </div>`;
}

function renderBjHands(hideDealer = true) {
    const playerContainer = document.getElementById('bjPlayerCards');
    const dealerContainer = document.getElementById('bjDealerCards');
    
    playerContainer.innerHTML = bjPlayerHand.map(c => renderCard(c)).join('');
    
    if (hideDealer && bjDealerHand.length >= 2) {
        dealerContainer.innerHTML = renderCard(bjDealerHand[0]) + renderCard(bjDealerHand[1], true);
    } else {
        dealerContainer.innerHTML = bjDealerHand.map(c => renderCard(c)).join('');
    }
    
    document.getElementById('bjPlayerScore').textContent = cardValue(bjPlayerHand);
    document.getElementById('bjDealerScore').textContent = hideDealer ? '?' : cardValue(bjDealerHand);
}

function startBj() {
    if (state.chips < bjBet) {
        showToast('Недостатньо фішок!', 'error');
        return;
    }
    
    state.chips -= bjBet;
    bjGameActive = true;
    
    createDeck();
    bjPlayerHand = [bjDeck.pop(), bjDeck.pop()];
    bjDealerHand = [bjDeck.pop(), bjDeck.pop()];
    
    renderBjHands(true);
    
    document.getElementById('bjResult').classList.add('hidden');
    document.getElementById('bjDealBtn').classList.add('hidden');
    document.getElementById('bjHitBtn').classList.remove('hidden');
    document.getElementById('bjStandBtn').classList.remove('hidden');
    document.getElementById('bjDoubleBtn').classList.remove('hidden');
    
    // Check for natural blackjack
    if (cardValue(bjPlayerHand) === 21) {
        bjStand();
    }
    
    updateUI();
}

function bjHit() {
    if (!bjGameActive) return;
    bjPlayerHand.push(bjDeck.pop());
    renderBjHands(true);
    
    if (cardValue(bjPlayerHand) > 21) {
        endBj('bust');
    } else if (cardValue(bjPlayerHand) === 21) {
        bjStand();
    }
}

function bjStand() {
    if (!bjGameActive) return;
    
    // Dealer draws
    while (cardValue(bjDealerHand) < 17) {
        bjDealerHand.push(bjDeck.pop());
    }
    
    const playerScore = cardValue(bjPlayerHand);
    const dealerScore = cardValue(bjDealerHand);
    
    renderBjHands(false);
    
    if (dealerScore > 21) {
        endBj('dealer_bust');
    } else if (playerScore > dealerScore) {
        endBj('win');
    } else if (playerScore < dealerScore) {
        endBj('lose');
    } else {
        endBj('push');
    }
}

function bjDouble() {
    if (!bjGameActive) return;
    if (state.chips < bjBet) {
        showToast('Недостатньо фішок для подвійної!', 'error');
        return;
    }
    
    state.chips -= bjBet;
    bjBet *= 2;
    document.getElementById('bjBetAmount').textContent = bjBet;
    
    bjPlayerHand.push(bjDeck.pop());
    renderBjHands(true);
    
    if (cardValue(bjPlayerHand) > 21) {
        endBj('bust');
    } else {
        bjStand();
    }
    
    updateUI();
}

function endBj(result) {
    bjGameActive = false;
    renderBjHands(false);
    
    const resultEl = document.getElementById('bjResult');
    resultEl.classList.remove('hidden');
    
    let winAmount = 0;
    let text = '';
    let color = '';
    
    switch(result) {
        case 'bust':
            text = '💀 Перебір! Ви програли';
            color = 'text-red-400';
            winAmount = 0;
            state.history.push({ game: 'Блек Джек', icon: '🃏', win: -bjBet });
            break;
        case 'dealer_bust':
            text = '🎉 Дилер перебрав! Ви виграли!';
            color = 'text-green-400';
            winAmount = bjBet * 2;
            state.totalWins++;
            state.history.push({ game: 'Блек Джек', icon: '🃏', win: bjBet });
            launchConfetti();
            break;
        case 'win':
            const isBlackjack = bjPlayerHand.length === 2 && cardValue(bjPlayerHand) === 21;
            if (isBlackjack) {
                text = '🃏 БЛЕК ДЖЕК! Ви виграли!';
                winAmount = Math.floor(bjBet * 2.5);
            } else {
                text = '🎉 Ви виграли!';
                winAmount = bjBet * 2;
            }
            color = 'text-green-400';
            state.totalWins++;
            state.history.push({ game: 'Блек Джек', icon: '🃏', win: winAmount - bjBet });
            launchConfetti();
            break;
        case 'lose':
            text = '😔 Дилер виграв';
            color = 'text-red-400';
            winAmount = 0;
            state.history.push({ game: 'Блек Джек', icon: '🃏', win: -bjBet });
            break;
        case 'push':
            text = '🤝 Нічія! Ставка повертається';
            color = 'text-yellow-400';
            winAmount = bjBet;
            state.history.push({ game: 'Блек Джек', icon: '🃏', win: 0 });
            break;
    }
    
    state.chips += winAmount;
    state.totalGames++;
    
    resultEl.textContent = text;
    resultEl.className = `text-center mb-4 text-xl font-bold ${color}`;
    
    showToast(text, winAmount > bjBet ? 'success' : (winAmount === bjBet ? 'info' : 'error'));
    
    // Reset bet to original if doubled
    if (bjBet > 10 && bjBet % 2 === 0) bjBet = bjBet / 2;
    document.getElementById('bjBetAmount').textContent = bjBet;
    
    // Show deal button again
    document.getElementById('bjDealBtn').classList.remove('hidden');
    document.getElementById('bjHitBtn').classList.add('hidden');
    document.getElementById('bjStandBtn').classList.add('hidden');
    document.getElementById('bjDoubleBtn').classList.add('hidden');
    
    updateUI();
}

// ============ EXCHANGE ============
function setupExchangePreviews() {
    const mtcInput = document.getElementById('moneyToChipsInput');
    const ctmInput = document.getElementById('chipsToMoneyInput');
    
    mtcInput.addEventListener('input', () => {
        const val = parseInt(mtcInput.value) || 0;
        document.getElementById('moneyToChipsPreview').textContent = val.toLocaleString('uk-UA') + ' фішок';
    });
    
    ctmInput.addEventListener('input', () => {
        const val = parseInt(ctmInput.value) || 0;
        document.getElementById('chipsToMoneyPreview').textContent = val.toLocaleString('uk-UA') + ' грн';
    });
}

function exchangeMoneyToChips() {
    const amount = parseInt(document.getElementById('moneyToChipsInput').value) || 0;
    if (amount <= 0) {
        showToast('Введіть суму!', 'error');
        return;
    }
    if (amount > state.money) {
        showToast('Недостатньо коштів!', 'error');
        return;
    }
    
    state.money -= amount;
    state.chips += amount;
    document.getElementById('moneyToChipsInput').value = '';
    document.getElementById('moneyToChipsPreview').textContent = '0 фішок';
    
    showToast(`💱 ${amount} грн → ${amount} фішок`, 'success');
    updateUI();
}

function exchangeChipsToMoney() {
    const amount = parseInt(document.getElementById('chipsToMoneyInput').value) || 0;
    if (amount <= 0) {
        showToast('Введіть кількість!', 'error');
        return;
    }
    if (amount > state.chips) {
        showToast('Недостатньо фішок!', 'error');
        return;
    }
    
    state.chips -= amount;
    state.money += amount;
    document.getElementById('chipsToMoneyInput').value = '';
    document.getElementById('chipsToMoneyPreview').textContent = '0 грн';
    
    showToast(`💱 ${amount} фішок → ${amount} грн`, 'success');
    updateUI();
}

// ============ START ============
document.addEventListener('DOMContentLoaded', init);