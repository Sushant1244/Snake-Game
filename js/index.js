// Game Constants & Variables
const boardSize = 24;
const levelStep = 5;
const maxObstacleCount = 16;
const bonusFoodDurationMs = 6500;
const MODE_CONFIG = {
    classic: {
        label: 'Classic',
        startingLives: 3,
        baseSpeed: 8,
        speedStep: 1.35,
        obstacleFactor: 1,
        bonusFoodSpawnChance: 0.22,
        bonusFoodEnabled: true
    },
    survival: {
        label: 'Survival',
        startingLives: 1,
        baseSpeed: 10,
        speedStep: 1.7,
        obstacleFactor: 1.5,
        bonusFoodSpawnChance: 0,
        bonusFoodEnabled: false
    },
    zen: {
        label: 'Zen',
        startingLives: 5,
        baseSpeed: 6,
        speedStep: 0.9,
        obstacleFactor: 0.45,
        bonusFoodSpawnChance: 0.12,
        bonusFoodEnabled: true
    }
};

const SNAKE_TYPE_CONFIG = {
    cobra: {
        label: 'Cobra',
        speedBoost: 0.45,
        streakWindowMs: 1800,
        scoreBoost: 0,
        bonusPointBoost: 1
    },
    python: {
        label: 'Python',
        speedBoost: -0.6,
        streakWindowMs: 2300,
        scoreBoost: 1,
        bonusPointBoost: 0
    },
    viper: {
        label: 'Viper',
        speedBoost: 1.1,
        streakWindowMs: 1450,
        scoreBoost: 0,
        bonusPointBoost: 2
    },
    boa: {
        label: 'Boa',
        speedBoost: -1.15,
        streakWindowMs: 2600,
        scoreBoost: 2,
        bonusPointBoost: 0
    }
};

let activeModeKey = 'classic';
let activeSnakeTypeKey = 'cobra';
let activeMode = MODE_CONFIG[activeModeKey];
let activeSnakeType = SNAKE_TYPE_CONFIG[activeSnakeTypeKey];
let inputDir = {x: 0, y: 0};
let pendingDir = {x: 0, y: 0};
const foodSound = new Audio('music/food.mp3');
const gameOverSound = new Audio('music/gameover.mp3');
const moveSound = new Audio('music/move.mp3');
const musicSound = new Audio('music/music.mp3');
musicSound.loop = true;
let speed = 8;
let score = 0;
let level = 1;
let lives = activeMode.startingLives;
let streak = 0;
let multiplier = 1;
let lastPaintTime = 0;
let lastFoodAt = 0;
let gameStarted = false;
let gamePaused = false;
let gameOver = false;
let obstacles = [];
let snakeArr = [
    {x: 13, y: 15}
];

let food = {x: 6, y: 7};
let bonusFood = null;
let hiscoreval = 0;

const board = document.getElementById('board');
const scoreBox = document.getElementById('scoreBox');
const hiscoreBox = document.getElementById('hiscoreBox');
const levelBox = document.getElementById('levelBox');
const livesBox = document.getElementById('livesBox');
const streakBox = document.getElementById('streakBox');
const modeBox = document.getElementById('modeBox');
const snakeBox = document.getElementById('snakeBox');
const statusBox = document.getElementById('statusBox');
const overlay = document.getElementById('overlay');
const startButton = document.getElementById('startButton');
const modeSelect = document.getElementById('modeSelect');
const snakeTypeSelect = document.getElementById('snakeTypeSelect');

function getStreakWindow() {
    return activeSnakeType.streakWindowMs;
}

function applyVisualTheme() {
    const modeClassList = Object.keys(MODE_CONFIG).map(key => `mode-${key}`);
    const snakeClassList = Object.keys(SNAKE_TYPE_CONFIG).map(key => `snake-type-${key}`);
    document.body.classList.remove(...modeClassList, ...snakeClassList);
    document.body.classList.add(`mode-${activeModeKey}`, `snake-type-${activeSnakeTypeKey}`);
}

function applySelectedProfiles(modeKey, snakeTypeKey) {
    activeModeKey = MODE_CONFIG[modeKey] ? modeKey : 'classic';
    activeSnakeTypeKey = SNAKE_TYPE_CONFIG[snakeTypeKey] ? snakeTypeKey : 'cobra';
    activeMode = MODE_CONFIG[activeModeKey];
    activeSnakeType = SNAKE_TYPE_CONFIG[activeSnakeTypeKey];
    applyVisualTheme();
    if (modeSelect) {
        modeSelect.value = activeModeKey;
    }
    if (snakeTypeSelect) {
        snakeTypeSelect.value = activeSnakeTypeKey;
    }
}

function updateHud(message) {
    scoreBox.innerHTML = score;
    hiscoreBox.innerHTML = hiscoreval;
    levelBox.innerHTML = level;
    livesBox.innerHTML = lives;
    streakBox.innerHTML = `x${multiplier}`;
    modeBox.innerHTML = `${activeMode.label}${lives === 1 ? ' - Danger' : ''}`;
    snakeBox.innerHTML = activeSnakeType.label;
    if(message){
        statusBox.innerHTML = message;
    }
}

function setDangerTheme() {
    document.body.classList.toggle('danger-theme', lives === 1 && !gameOver && activeModeKey !== 'zen');
}

function setOverlayVisible(isVisible) {
    overlay.classList.toggle('visible', isVisible);
}

function isSamePoint(a, b) {
    return a.x === b.x && a.y === b.y;
}

function randomCell() {
    return {
        x: 1 + Math.floor(Math.random() * (boardSize - 2)),
        y: 1 + Math.floor(Math.random() * (boardSize - 2))
    };
}

function hasCollision(point, snake = snakeArr, blockedCells = obstacles) {
    return snake.some(segment => isSamePoint(segment, point)) || blockedCells.some(cell => isSamePoint(cell, point));
}

function placeFood() {
    let candidate = randomCell();
    while (hasCollision(candidate) || isSamePoint(candidate, food) || (bonusFood && isSamePoint(candidate, bonusFood))) {
        candidate = randomCell();
    }
    food = candidate;
}

function placeBonusFood(now) {
    if (!activeMode.bonusFoodEnabled) {
        return;
    }
    let candidate = randomCell();
    while (hasCollision(candidate) || isSamePoint(candidate, food)) {
        candidate = randomCell();
    }
    bonusFood = {
        x: candidate.x,
        y: candidate.y,
        expiresAt: now + bonusFoodDurationMs,
        points: 3 + level + activeSnakeType.bonusPointBoost
    };
}

function rebuildObstacles() {
    const rawCount = Math.max(0, level - 1) * 2 * activeMode.obstacleFactor;
    const targetCount = Math.min(maxObstacleCount, Math.round(rawCount));
    const nextObstacles = [];

    while (nextObstacles.length < targetCount) {
        const candidate = randomCell();
        const occupied = hasCollision(candidate, snakeArr, nextObstacles) || isSamePoint(candidate, food) || (bonusFood && isSamePoint(candidate, bonusFood));
        if (!occupied) {
            nextObstacles.push(candidate);
        }
    }

    obstacles = nextObstacles;
}

function recalculateSpeed() {
    speed = activeMode.baseSpeed + (level - 1) * activeMode.speedStep + activeSnakeType.speedBoost;
    speed = Math.max(4.5, speed);
}

function resetSnakeToSafeCell() {
    let spawn = {x: Math.floor(boardSize / 2), y: Math.floor(boardSize / 2)};
    while (hasCollision(spawn, [], obstacles) || isSamePoint(spawn, food) || (bonusFood && isSamePoint(spawn, bonusFood))) {
        spawn = randomCell();
    }
    snakeArr = [spawn];
}

function restartGame(showOverlay = true) {
    inputDir = {x: 0, y: 0};
    pendingDir = {x: 0, y: 0};
    snakeArr = [{x: 13, y: 15}];
    score = 0;
    level = 1;
    lives = activeMode.startingLives;
    streak = 0;
    multiplier = 1;
    lastFoodAt = 0;
    bonusFood = null;
    gameStarted = false;
    gamePaused = false;
    gameOver = false;
    recalculateSpeed();
    food = {x: 6, y: 7};
    rebuildObstacles();
    placeFood();
    updateHud('Press any arrow key to start');
    setOverlayVisible(showOverlay);
    musicSound.currentTime = 0;
    setDangerTheme();
    renderBoard();
}

function startRun() {
    if (!gameStarted) {
        gameStarted = true;
        gamePaused = false;
        setOverlayVisible(false);
        updateHud('Running');
        musicSound.play().catch(() => {});
    }
}

function togglePause() {
    if (!gameStarted || gameOver) {
        return;
    }
    gamePaused = !gamePaused;
    setOverlayVisible(gamePaused);
    updateHud(gamePaused ? 'Paused' : 'Running');
}

// Game Functions
function main(ctime) {
    globalThis.requestAnimationFrame(main);
    if(gamePaused || !gameStarted || gameOver){
        return;
    }
    if((ctime - lastPaintTime)/1000 < 1/speed){
        return;
    }
    lastPaintTime = ctime;
    gameEngine();
}

function isCollide(point, snake = snakeArr, blockedCells = obstacles) {
    const hitsWall = point.x >= boardSize || point.x <= 0 || point.y >= boardSize || point.y <= 0;
    const hitsSnake = snake.some((segment, index) => index > 0 && isSamePoint(segment, point));
    const hitsObstacle = blockedCells.some(cell => isSamePoint(cell, point));

    return hitsWall || hitsSnake || hitsObstacle;
}

function resolveCrash() {
    gameOverSound.play();
    lives -= 1;
    streak = 0;
    multiplier = 1;
    bonusFood = null;

    if (lives <= 0) {
        musicSound.pause();
        gameOver = true;
        gameStarted = false;
        gamePaused = false;
        setOverlayVisible(true);
        updateHud('Out of lives. Press R to restart');
        setDangerTheme();
        renderBoard();
        return;
    }

    gameStarted = false;
    gamePaused = false;
    inputDir = {x: 0, y: 0};
    pendingDir = {x: 0, y: 0};
    resetSnakeToSafeCell();
    setOverlayVisible(true);
    updateHud(`Life lost. ${lives} left`);
    setDangerTheme();
    renderBoard();
}

function applyStreak(now, increment = true) {
    const withinWindow = now - lastFoodAt <= getStreakWindow();
    if (!increment) {
        return;
    }
    streak = withinWindow ? streak + 1 : 1;
    multiplier = Math.min(5, 1 + Math.floor(streak / 3));
    lastFoodAt = now;
}

function applyLevelAndHighScore() {
    while (score >= level * levelStep) {
        level += 1;
        rebuildObstacles();
        recalculateSpeed();
    }

    if(score > hiscoreval){
        hiscoreval = score;
        localStorage.setItem('hiscore', JSON.stringify(hiscoreval));
    }
}

function eatNormalFood(now) {
    foodSound.play();
    applyStreak(now);
    const gained = multiplier + activeSnakeType.scoreBoost;
    score += gained;
    placeFood();

    if (!bonusFood && Math.random() < activeMode.bonusFoodSpawnChance) {
        placeBonusFood(now);
    }

    return gained;
}

function eatBonusFood(now) {
    foodSound.play();
    applyStreak(now);
    const gained = (bonusFood?.points || 0) + multiplier;
    score += gained;
    bonusFood = null;
    return gained;
}

function resolveFoodAndTail(nextHead, now) {
    if(nextHead.y === food.y && nextHead.x === food.x){
        return eatNormalFood(now);
    }

    if (nextHead.y === bonusFood?.y && nextHead.x === bonusFood?.x) {
        return eatBonusFood(now);
    }

    snakeArr.pop();
    if (streak > 0 && now - lastFoodAt > getStreakWindow() * 2) {
        streak = 0;
        multiplier = 1;
    }
    return 0;
}

function gameEngine(){
    inputDir = pendingDir;
    if (inputDir.x === 0 && inputDir.y === 0) {
        renderBoard();
        return;
    }

    const now = Date.now();
    if (bonusFood && now > bonusFood.expiresAt) {
        bonusFood = null;
    }

    const nextHead = {
        x: snakeArr[0].x + inputDir.x,
        y: snakeArr[0].y + inputDir.y
    };

    if (isCollide(nextHead)) {
        resolveCrash();
        return;
    }

    snakeArr.unshift(nextHead);
    const gained = resolveFoodAndTail(nextHead, now);

    applyLevelAndHighScore();

    renderBoard();
    if (gained > 0) {
        updateHud(`+${gained} points`);
    }
    else {
        updateHud(gamePaused ? 'Paused' : 'Running');
    }
    setDangerTheme();
}

function getHeadAngle(dir) {
    if (dir.x === 1) {
        return 90;
    }
    if (dir.x === -1) {
        return -90;
    }
    if (dir.y === 1) {
        return 180;
    }
    return 0;
}

function renderBoard() {
    board.innerHTML = "";
    snakeArr.forEach((e, index)=>{
        const snakeElement = document.createElement('div');
        snakeElement.style.gridRowStart = e.y;
        snakeElement.style.gridColumnStart = e.x;

        if(index === 0){
            snakeElement.classList.add('head');
            snakeElement.style.setProperty('--head-rotation', `${getHeadAngle(inputDir)}deg`);
        }
        else{
            snakeElement.classList.add('snake');
            snakeElement.style.animationDelay = `${(index % 8) * 0.06}s`;
        }
        board.appendChild(snakeElement);
    });

    obstacles.forEach((obstacle) => {
        const obstacleElement = document.createElement('div');
        obstacleElement.style.gridRowStart = obstacle.y;
        obstacleElement.style.gridColumnStart = obstacle.x;
        obstacleElement.classList.add('obstacle');
        board.appendChild(obstacleElement);
    });

    // Display the food
    const foodElement = document.createElement('div');
    foodElement.style.gridRowStart = food.y;
    foodElement.style.gridColumnStart = food.x;
    foodElement.classList.add('food');
    board.appendChild(foodElement);

    if (bonusFood) {
        const bonusFoodElement = document.createElement('div');
        bonusFoodElement.style.gridRowStart = bonusFood.y;
        bonusFoodElement.style.gridColumnStart = bonusFood.x;
        bonusFoodElement.classList.add('bonus-food');
        board.appendChild(bonusFoodElement);
    }
}


// Main logic starts here
let hiscore = localStorage.getItem("hiscore");
if(hiscore === null){
    hiscoreval = 0;
    localStorage.setItem("hiscore", JSON.stringify(hiscoreval))
}
else{
    hiscoreval = JSON.parse(hiscore);
    hiscoreBox.innerHTML = hiscoreval;
}

updateHud('Press any arrow key to start');
applySelectedProfiles(activeModeKey, activeSnakeTypeKey);
restartGame(true);
globalThis.requestAnimationFrame(main);
startButton.addEventListener('click', () => {
    restartGame(false);
    startRun();
});

modeSelect.addEventListener('change', () => {
    applySelectedProfiles(modeSelect.value, snakeTypeSelect.value);
    restartGame(true);
    updateHud('Profile updated. Press Start');
});

snakeTypeSelect.addEventListener('change', () => {
    applySelectedProfiles(modeSelect.value, snakeTypeSelect.value);
    restartGame(true);
    updateHud('Profile updated. Press Start');
});

globalThis.addEventListener('keydown', e =>{
    if (e.key === 'p' || e.key === 'P') {
        togglePause();
        return;
    }

    if (e.key === 'r' || e.key === 'R') {
        restartGame(false);
        startRun();
        return;
    }

    let nextDir = null;
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            nextDir = {x: 0, y: -1};
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            nextDir = {x: 0, y: 1};
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            nextDir = {x: -1, y: 0};
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            nextDir = {x: 1, y: 0};
            break;
        default:
            break;
    }

    if (!nextDir) {
        return;
    }

    const isReverse = nextDir.x === -inputDir.x && nextDir.y === -inputDir.y;
    if (isReverse && (inputDir.x !== 0 || inputDir.y !== 0)) {
        return;
    }

    pendingDir = nextDir;
    if (!gameStarted) {
        startRun();
    }
    moveSound.play().catch(() => {});
});