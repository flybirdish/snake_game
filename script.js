// 游戏配置
const GAME_CONFIG = {
    MIN_CANVAS_SIZE: 280,
    MAX_CANVAS_SIZE: 500,
    GRID_SIZE: 20,
    SPEED_LEVELS: {
        1: 200,  // 慢速
        2: 150,  // 中慢
        3: 120,  // 中等
        4: 100,  // 中快
        5: 80    // 快速
    },
    SPEED_INCREMENT: 10,
    MIN_SPEED: 50
};

// 游戏状态
let gameState = {
    isRunning: false,
    isPaused: false,
    score: 0,
    highScore: localStorage.getItem('snakeHighScore') || 0,
    userSpeedLevel: 3,  // 用户选择的速度等级 (1-5)
    baseSpeed: GAME_CONFIG.SPEED_LEVELS[3],  // 基础速度
    currentSpeed: GAME_CONFIG.SPEED_LEVELS[3],  // 当前实际速度
    gameLoop: null
};

// 游戏对象
let snake = {
    body: [{ x: 200, y: 200 }],
    direction: { x: 0, y: 0 },
    nextDirection: { x: 0, y: 0 }
};

let food = {
    x: 0,
    y: 0
};

// DOM 元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const speedSlider = document.getElementById('speedSlider');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const gameOverModal = document.getElementById('gameOverModal');
const finalScoreElement = document.getElementById('finalScore');
const newRecordElement = document.getElementById('newRecord');
const playAgainBtn = document.getElementById('playAgainBtn');

// 计算画布大小
function calculateCanvasSize() {
    const containerWidth = document.querySelector('.container').offsetWidth;
    const availableWidth = Math.min(containerWidth - 40, window.innerWidth - 40);
    
    // 确保画布大小是网格大小的倍数
    const gridCount = Math.floor(availableWidth / GAME_CONFIG.GRID_SIZE);
    const calculatedSize = gridCount * GAME_CONFIG.GRID_SIZE;
    
    // 限制在最小和最大尺寸之间
    return Math.max(
        GAME_CONFIG.MIN_CANVAS_SIZE,
        Math.min(GAME_CONFIG.MAX_CANVAS_SIZE, calculatedSize)
    );
}

// 初始化游戏
function initGame() {
    // 动态设置画布大小
    const canvasSize = calculateCanvasSize();
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    
    // 更新游戏配置中的画布大小
    GAME_CONFIG.CANVAS_SIZE = canvasSize;
    
    // 初始化蛇（居中位置）
    const centerX = Math.floor(canvasSize / 2 / GAME_CONFIG.GRID_SIZE) * GAME_CONFIG.GRID_SIZE;
    const centerY = Math.floor(canvasSize / 2 / GAME_CONFIG.GRID_SIZE) * GAME_CONFIG.GRID_SIZE;
    snake.body = [{ x: centerX, y: centerY }];
    snake.direction = { x: 0, y: 0 };
    snake.nextDirection = { x: 0, y: 0 };
    
    // 生成第一个食物
    generateFood();
    
    // 重置游戏状态
    gameState.score = 0;
    gameState.userSpeedLevel = parseInt(speedSlider.value);
    gameState.baseSpeed = GAME_CONFIG.SPEED_LEVELS[gameState.userSpeedLevel];
    gameState.currentSpeed = gameState.baseSpeed;
    gameState.isRunning = false;
    gameState.isPaused = false;
    
    // 更新UI
    updateUI();
    drawGame();
    
    // 设置按钮状态
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resetBtn.disabled = false;
}

// 生成食物
function generateFood() {
    const gridSize = GAME_CONFIG.GRID_SIZE;
    const maxX = Math.floor(GAME_CONFIG.CANVAS_SIZE / gridSize) - 1;
    const maxY = Math.floor(GAME_CONFIG.CANVAS_SIZE / gridSize) - 1;
    
    do {
        food.x = Math.floor(Math.random() * (maxX + 1)) * gridSize;
        food.y = Math.floor(Math.random() * (maxY + 1)) * gridSize;
    } while (isSnakePosition(food.x, food.y));
}

// 检查位置是否在蛇身上
function isSnakePosition(x, y) {
    return snake.body.some(segment => segment.x === x && segment.y === y);
}

// 开始游戏
function startGame() {
    if (!gameState.isRunning) {
        gameState.isRunning = true;
        gameState.isPaused = false;
        
        // 如果蛇没有方向，设置初始方向
        if (snake.direction.x === 0 && snake.direction.y === 0) {
            snake.direction = { x: GAME_CONFIG.GRID_SIZE, y: 0 };
            snake.nextDirection = { x: GAME_CONFIG.GRID_SIZE, y: 0 };
        }
        
        gameLoop();
        updateButtonStates();
    }
}

// 暂停/继续游戏
function togglePause() {
    if (gameState.isRunning) {
        gameState.isPaused = !gameState.isPaused;
        if (!gameState.isPaused) {
            gameLoop();
        }
        updateButtonStates();
    }
}

// 重置游戏
function resetGame() {
    if (gameState.gameLoop) {
        clearTimeout(gameState.gameLoop);
    }
    initGame();
}

// 游戏主循环
function gameLoop() {
    if (!gameState.isRunning || gameState.isPaused) {
        return;
    }
    
    // 更新蛇的方向
    snake.direction = { ...snake.nextDirection };
    
    // 移动蛇
    moveSnake();
    
    // 检查碰撞
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    // 检查是否吃到食物
    if (checkFoodCollision()) {
        eatFood();
    }
    
    // 绘制游戏
    drawGame();
    
    // 继续游戏循环
    gameState.gameLoop = setTimeout(gameLoop, gameState.currentSpeed);
}

// 移动蛇
function moveSnake() {
    const head = { ...snake.body[0] };
    head.x += snake.direction.x;
    head.y += snake.direction.y;
    
    snake.body.unshift(head);
    
    // 如果没有吃到食物，移除尾部
    if (!checkFoodCollision()) {
        snake.body.pop();
    }
}

// 检查碰撞
function checkCollision() {
    const head = snake.body[0];
    
    // 检查墙壁碰撞
    if (head.x < 0 || head.x >= GAME_CONFIG.CANVAS_SIZE || 
        head.y < 0 || head.y >= GAME_CONFIG.CANVAS_SIZE) {
        return true;
    }
    
    // 检查自身碰撞
    for (let i = 1; i < snake.body.length; i++) {
        if (head.x === snake.body[i].x && head.y === snake.body[i].y) {
            return true;
        }
    }
    
    return false;
}

// 检查食物碰撞
function checkFoodCollision() {
    const head = snake.body[0];
    return head.x === food.x && head.y === food.y;
}

// 吃食物
function eatFood() {
    gameState.score += 10;
    
    // 每10分提升速度（基于用户选择的基础速度）
    if (gameState.score % 100 === 0 && gameState.currentSpeed > GAME_CONFIG.MIN_SPEED) {
        gameState.currentSpeed = Math.max(GAME_CONFIG.MIN_SPEED, gameState.currentSpeed - GAME_CONFIG.SPEED_INCREMENT);
    }
    
    // 生成新食物
    generateFood();
    
    // 更新UI
    updateUI();
}

// 游戏结束
function gameOver() {
    gameState.isRunning = false;
    gameState.isPaused = false;
    
    // 检查是否创造新纪录
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('snakeHighScore', gameState.highScore);
        newRecordElement.style.display = 'block';
    } else {
        newRecordElement.style.display = 'none';
    }
    
    // 显示游戏结束模态框
    finalScoreElement.textContent = gameState.score;
    gameOverModal.style.display = 'block';
    
    updateButtonStates();
}

// 绘制游戏
function drawGame() {
    // 清空画布
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, 0, GAME_CONFIG.CANVAS_SIZE, GAME_CONFIG.CANVAS_SIZE);
    
    // 绘制网格
    drawGrid();
    
    // 绘制蛇
    drawSnake();
    
    // 绘制食物
    drawFood();
}

// 绘制网格
function drawGrid() {
    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 1;
    
    for (let i = 0; i <= GAME_CONFIG.CANVAS_SIZE; i += GAME_CONFIG.GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, GAME_CONFIG.CANVAS_SIZE);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(GAME_CONFIG.CANVAS_SIZE, i);
        ctx.stroke();
    }
}

// 绘制蛇
function drawSnake() {
    snake.body.forEach((segment, index) => {
        if (index === 0) {
            // 蛇头
            ctx.fillStyle = '#27ae60';
            ctx.fillRect(segment.x + 2, segment.y + 2, GAME_CONFIG.GRID_SIZE - 4, GAME_CONFIG.GRID_SIZE - 4);
            
            // 蛇头眼睛
            ctx.fillStyle = '#fff';
            const eyeSize = 3;
            const eyeOffset = 5;
            
            if (snake.direction.x > 0) { // 向右
                ctx.fillRect(segment.x + GAME_CONFIG.GRID_SIZE - eyeOffset, segment.y + eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(segment.x + GAME_CONFIG.GRID_SIZE - eyeOffset, segment.y + GAME_CONFIG.GRID_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
            } else if (snake.direction.x < 0) { // 向左
                ctx.fillRect(segment.x + eyeOffset - eyeSize, segment.y + eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(segment.x + eyeOffset - eyeSize, segment.y + GAME_CONFIG.GRID_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
            } else if (snake.direction.y > 0) { // 向下
                ctx.fillRect(segment.x + eyeOffset, segment.y + GAME_CONFIG.GRID_SIZE - eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(segment.x + GAME_CONFIG.GRID_SIZE - eyeOffset - eyeSize, segment.y + GAME_CONFIG.GRID_SIZE - eyeOffset, eyeSize, eyeSize);
            } else if (snake.direction.y < 0) { // 向上
                ctx.fillRect(segment.x + eyeOffset, segment.y + eyeOffset - eyeSize, eyeSize, eyeSize);
                ctx.fillRect(segment.x + GAME_CONFIG.GRID_SIZE - eyeOffset - eyeSize, segment.y + eyeOffset - eyeSize, eyeSize, eyeSize);
            }
        } else {
            // 蛇身
            ctx.fillStyle = '#2ecc71';
            ctx.fillRect(segment.x + 1, segment.y + 1, GAME_CONFIG.GRID_SIZE - 2, GAME_CONFIG.GRID_SIZE - 2);
        }
    });
}

// 绘制食物
function drawFood() {
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(food.x + 2, food.y + 2, GAME_CONFIG.GRID_SIZE - 4, GAME_CONFIG.GRID_SIZE - 4);
    
    // 添加食物光泽效果
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(food.x + 4, food.y + 4, GAME_CONFIG.GRID_SIZE - 8, GAME_CONFIG.GRID_SIZE - 8);
}

// 更新UI
function updateUI() {
    scoreElement.textContent = gameState.score;
    highScoreElement.textContent = gameState.highScore;
}

// 更新按钮状态
function updateButtonStates() {
    if (gameState.isRunning && !gameState.isPaused) {
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        pauseBtn.textContent = '暂停';
    } else if (gameState.isRunning && gameState.isPaused) {
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        pauseBtn.textContent = '继续';
    } else {
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.textContent = '暂停';
    }
}

// 速度控制
function handleSpeedChange() {
    if (!gameState.isRunning) {
        // 只有在游戏未运行时才能改变速度
        gameState.userSpeedLevel = parseInt(speedSlider.value);
        gameState.baseSpeed = GAME_CONFIG.SPEED_LEVELS[gameState.userSpeedLevel];
        gameState.currentSpeed = gameState.baseSpeed;
        updateUI();
    }
}

// 触摸控制
function handleTouchControl(direction) {
    if (!gameState.isRunning) return;
    
    switch (direction) {
        case 'up':
            if (snake.direction.y === 0) {
                snake.nextDirection = { x: 0, y: -GAME_CONFIG.GRID_SIZE };
            }
            break;
        case 'down':
            if (snake.direction.y === 0) {
                snake.nextDirection = { x: 0, y: GAME_CONFIG.GRID_SIZE };
            }
            break;
        case 'left':
            if (snake.direction.x === 0) {
                snake.nextDirection = { x: -GAME_CONFIG.GRID_SIZE, y: 0 };
            }
            break;
        case 'right':
            if (snake.direction.x === 0) {
                snake.nextDirection = { x: GAME_CONFIG.GRID_SIZE, y: 0 };
            }
            break;
    }
}

// 键盘控制
function handleKeyPress(event) {
    if (!gameState.isRunning) return;
    
    const key = event.key;
    
    switch (key) {
        case 'ArrowUp':
            if (snake.direction.y === 0) {
                snake.nextDirection = { x: 0, y: -GAME_CONFIG.GRID_SIZE };
            }
            break;
        case 'ArrowDown':
            if (snake.direction.y === 0) {
                snake.nextDirection = { x: 0, y: GAME_CONFIG.GRID_SIZE };
            }
            break;
        case 'ArrowLeft':
            if (snake.direction.x === 0) {
                snake.nextDirection = { x: -GAME_CONFIG.GRID_SIZE, y: 0 };
            }
            break;
        case 'ArrowRight':
            if (snake.direction.x === 0) {
                snake.nextDirection = { x: GAME_CONFIG.GRID_SIZE, y: 0 };
            }
            break;
        case ' ':
            event.preventDefault();
            togglePause();
            break;
    }
}

// 事件监听器
document.addEventListener('keydown', handleKeyPress);

speedSlider.addEventListener('input', handleSpeedChange);

// 触摸控制事件监听器
document.querySelectorAll('.touch-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const direction = btn.getAttribute('data-direction');
        handleTouchControl(direction);
    });
    
    // 防止触摸时的默认行为
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
    });
});

// 窗口大小变化监听
window.addEventListener('resize', () => {
    if (!gameState.isRunning) {
        initGame();
    }
});

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
resetBtn.addEventListener('click', resetGame);
playAgainBtn.addEventListener('click', () => {
    gameOverModal.style.display = 'none';
    resetGame();
});

// 点击模态框外部关闭
gameOverModal.addEventListener('click', (event) => {
    if (event.target === gameOverModal) {
        gameOverModal.style.display = 'none';
    }
});

// 初始化游戏
initGame();