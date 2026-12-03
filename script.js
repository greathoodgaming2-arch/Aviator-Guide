const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const betInput = document.getElementById('betInput');
const placeBetBtn = document.getElementById('placeBetBtn');
const cashOutBtn = document.getElementById('cashOutBtn');
const balanceDisplay = document.getElementById('balance-display');
const resetBalanceBtn = document.getElementById('resetBalanceBtn');

function resizeCanvas() {
    canvas.width = canvas.clientWidth || 800;
    canvas.height = canvas.clientHeight || 450;
}
resizeCanvas();
window.addEventListener('resize', () => {
    resizeCanvas();
    draw();
});

let balance = 50000; // Starting Balance set to 50,000
let currentBet = 0;
let multiplier = 1.00;
let crashPoint = 0;
let gameState = 'IDLE';
let startTime = 0;
let statusMessage = "Place your bet to start";

function updateBalance() {
    if (balanceDisplay) {
        balanceDisplay.textContent = `Balance: ₹${balance.toFixed(2)}`;
    }
}

// Reset Balance logic
if (resetBalanceBtn) {
    resetBalanceBtn.addEventListener('click', () => {
        balance = 50000;
        updateBalance();
        statusMessage = "Balance reset to ₹50,000";
        if (gameState !== 'FLYING') {
            draw();
        }
    });
}

function generateCrashPoint() {
    if (Math.random() < 0.1) {
        return parseFloat((1 + Math.random() * 0.2).toFixed(2));
    }
    const random = Math.random();
    const crash = 1 / (1 - random * 0.93);
    return parseFloat(Math.min(crash, 50).toFixed(2));
}

placeBetBtn.addEventListener('click', () => {
    if (gameState === 'FLYING') return;

    const betAmount = parseFloat(betInput.value);
    if (isNaN(betAmount) || betAmount <= 0) {
        statusMessage = "Enter a valid bet amount";
        draw();
        return;
    }
    if (betAmount > balance) {
        statusMessage = "Insufficient balance";
        draw();
        return;
    }

    resizeCanvas();
    balance -= betAmount;
    updateBalance();
    currentBet = betAmount;
    multiplier = 1.00;
    crashPoint = generateCrashPoint();
    gameState = 'FLYING';
    startTime = Date.now();
    statusMessage = "";

    placeBetBtn.disabled = true;
    cashOutBtn.disabled = false;

    requestAnimationFrame(gameLoop);
});

cashOutBtn.addEventListener('click', () => {
    if (gameState !== 'FLYING') return;

    const winAmount = currentBet * multiplier;
    balance += winAmount;
    updateBalance();
    gameState = 'CASHED_OUT';
    statusMessage = `Cashed Out! Won ₹${winAmount.toFixed(2)}`;

    placeBetBtn.disabled = false;
    cashOutBtn.disabled = true;
    draw();
});

function gameLoop() {
    if (gameState !== 'FLYING') return;

    const elapsedSeconds = Math.max(0, (Date.now() - startTime) / 1000);
    multiplier = Math.pow(Math.E, 0.08 * elapsedSeconds);

    if (!Number.isFinite(multiplier)) {
        multiplier = 1.00;
    }

    if (multiplier >= crashPoint) {
        multiplier = crashPoint;
        gameState = 'CRASHED';
        statusMessage = `FLEW AWAY! @ ${crashPoint.toFixed(2)}x`;
        placeBetBtn.disabled = false;
        cashOutBtn.disabled = true;
        draw();
        return;
    }

    cashOutBtn.textContent = `Cash Out (₹${(currentBet * multiplier).toFixed(0)})`;
    draw();
    requestAnimationFrame(gameLoop);
}

function draw() {
    const w = canvas.width || 800;
    const h = canvas.height || 450;

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Curve and Plane
    if (gameState === 'FLYING' || gameState === 'CASHED_OUT') {
        const safeMult = Number.isFinite(multiplier) ? Math.max(1, multiplier) : 1;
        const progress = Math.min((safeMult - 1) / 4, 0.85);
        const startX = 40;
        const startY = h - 40;
        const endX = startX + (w - 100) * progress;
        const endY = startY - (h - 120) * Math.pow(progress, 0.85);

        if (Number.isFinite(endX) && Number.isFinite(endY) && Number.isFinite(startY)) {
            const gradient = ctx.createLinearGradient(0, endY, 0, startY);
            gradient.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
            gradient.addColorStop(1, 'rgba(239, 68, 68, 0.0)');

            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.quadraticCurveTo(startX + (endX - startX) * 0.5, startY, endX, endY);
            ctx.lineTo(endX, startY);
            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.quadraticCurveTo(startX + (endX - startX) * 0.5, startY, endX, endY);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 4;
            ctx.stroke();

            // Detailed Plane
            ctx.save();
            ctx.translate(endX, endY);
            ctx.rotate(-0.25);

            // Plane Body
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(25, 0);
            ctx.lineTo(-15, -12);
            ctx.lineTo(-8, 0);
            ctx.lineTo(-15, 12);
            ctx.closePath();
            ctx.fill();

            // Wing
            ctx.fillStyle = '#fCA5A5';
            ctx.beginPath();
            ctx.moveTo(5, -2);
            ctx.lineTo(-5, -25);
            ctx.lineTo(5, -10);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#fCA5A5';
            ctx.beginPath();
            ctx.moveTo(5, 2);
            ctx.lineTo(-5, 25);
            ctx.lineTo(5, 10);
            ctx.closePath();
            ctx.fill();

            // Cockpit Window
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(10, -3, 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    if (gameState !== 'FLYING') {
        cashOutBtn.textContent = 'Cash Out';
    }

    ctx.textAlign = 'center';
    if (gameState === 'CRASHED') {
        ctx.fillStyle = '#ef4444';
    } else if (gameState === 'CASHED_OUT') {
        ctx.fillStyle = '#10b981';
    } else {
        ctx.fillStyle = '#ffffff';
    }

    ctx.font = 'bold 56px Arial, sans-serif';
    ctx.fillText(`${multiplier.toFixed(2)}x`, w / 2, h / 2);

    if (statusMessage) {
        ctx.font = 'bold 20px Arial, sans-serif';
        ctx.fillStyle = gameState === 'CRASHED' ? '#f87171' : '#34d399';
        ctx.fillText(statusMessage, w / 2, h / 2 + 45);
    }
}

updateBalance();
draw();