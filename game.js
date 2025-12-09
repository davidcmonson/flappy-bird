const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('scoreDisplay');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreDisplay = document.getElementById('finalScore');
const bestScoreDisplay = document.getElementById('bestScore');

canvas.width = 400;
canvas.height = 600;

// ============ CONFIGURATION CONSTANTS ============
const CONFIG = {
    canvas: {
        width: 400,
        height: 600,
        groundHeight: 50
    },
    bird: {
        x: 80,
        startY: 250,
        width: 40,
        height: 40,
        radius: 18, // Circular hitbox radius
        gravity: 0.35,
        jumpStrength: -7.5,
        maxRotation: 90,
        minRotation: -30
    },
    pipes: {
        width: 60,
        initialGap: 200,
        minGap: 140,
        speed: 2,
        maxSpeed: 4,
        spawnInterval: 150,
        minHeight: 80,
        capHeight: 30,
        capExtension: 5
    },
    difficulty: {
        speedIncreaseInterval: 10, // Every 10 points
        gapDecreaseInterval: 15, // Every 15 points
        gapDecreaseAmount: 5
    },
    colors: {
        sky: '#70c5ce',
        bird: '#FFD700',
        pipe: '#5cb85c',
        pipeStroke: '#4a934a',
        ground: '#DEB887',
        grass: '#9ACD32'
    },
    audio: {
        enabled: true
    }
};

// ============ CHARACTER IMAGES ============
const characterImages = [];
let imagesLoaded = 0;
let currentImageIndex = 0;
let imageLoadError = false;

// Load the 3 character images with error handling
const imageNames = ['Base Dot.png', 'Oh Dot.png', 'Yay Dot.png'];
imageNames.forEach((name, index) => {
    const img = new Image();
    img.src = name;
    img.onload = () => {
        imagesLoaded++;
        console.log(`Loaded image ${index + 1}/${imageNames.length}: ${name}`);
    };
    img.onerror = () => {
        console.warn(`Failed to load image: ${name}. Using fallback graphics.`);
        imageLoadError = true;
    };
    characterImages.push(img);
});

// ============ AUDIO SYSTEM ============
const sounds = {
    jump: null,
    score: null,
    hit: null
};

// Simple audio synthesis for sound effects
function createBeep(frequency, duration, type = 'sine') {
    if (!CONFIG.audio.enabled) return;
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = type;

        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.warn('Audio not supported:', e);
        CONFIG.audio.enabled = false;
    }
}

sounds.jump = () => createBeep(400, 0.1, 'square');
sounds.score = () => createBeep(800, 0.15, 'sine');
sounds.hit = () => createBeep(150, 0.3, 'sawtooth');

// ============ GAME STATE ============
let gameState = 'start'; // 'start', 'playing', 'gameOver', 'paused'
let score = 0;
let bestScore = localStorage.getItem('bestScore') || 0;
bestScoreDisplay.textContent = bestScore;

// ============ BIRD OBJECT ============
const bird = {
    x: CONFIG.bird.x,
    y: CONFIG.bird.startY,
    width: CONFIG.bird.width,
    height: CONFIG.bird.height,
    velocity: 0,
    rotation: 0
};

// ============ GAME VARIABLES ============
const pipes = [];
let pipeSpeed = CONFIG.pipes.speed;
let pipeGap = CONFIG.pipes.initialGap;
let frameCount = 0;

// ============ PARTICLE SYSTEM ============
const particles = [];

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.life = 1;
        this.decay = 0.02;
        this.size = Math.random() * 4 + 2;
        this.color = color;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function createParticles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// ============ BACKGROUND CACHING ============
let backgroundCanvas = null;
let backgroundCached = false;

function cacheBackground() {
    backgroundCanvas = document.createElement('canvas');
    backgroundCanvas.width = CONFIG.canvas.width;
    backgroundCanvas.height = CONFIG.canvas.height;
    const bgCtx = backgroundCanvas.getContext('2d');

    // Sky
    bgCtx.fillStyle = CONFIG.colors.sky;
    bgCtx.fillRect(0, 0, backgroundCanvas.width, backgroundCanvas.height);

    // Clouds
    bgCtx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    bgCtx.beginPath();
    bgCtx.arc(80, 100, 30, 0, Math.PI * 2);
    bgCtx.arc(110, 90, 40, 0, Math.PI * 2);
    bgCtx.arc(140, 100, 30, 0, Math.PI * 2);
    bgCtx.fill();

    bgCtx.beginPath();
    bgCtx.arc(280, 150, 25, 0, Math.PI * 2);
    bgCtx.arc(305, 145, 35, 0, Math.PI * 2);
    bgCtx.arc(330, 150, 25, 0, Math.PI * 2);
    bgCtx.fill();

    backgroundCached = true;
}

// ============ INPUT HANDLING ============
function handleInput() {
    if (gameState === 'start') {
        gameState = 'playing';
        startScreen.classList.add('hidden');
        bird.velocity = CONFIG.bird.jumpStrength;
        cycleCharacterImage();
        sounds.jump();
        createParticles(bird.x + bird.width / 2, bird.y + bird.height / 2, 8, '#FFD700');
    } else if (gameState === 'playing') {
        bird.velocity = CONFIG.bird.jumpStrength;
        cycleCharacterImage();
        sounds.jump();
        createParticles(bird.x + bird.width / 2, bird.y + bird.height / 2, 8, '#FFD700');
    } else if (gameState === 'paused') {
        gameState = 'playing';
    } else if (gameState === 'gameOver') {
        resetGame();
    }
}

function togglePause() {
    if (gameState === 'playing') {
        gameState = 'paused';
    } else if (gameState === 'paused') {
        gameState = 'playing';
    }
}

// Cycle through character images on jump
function cycleCharacterImage() {
    currentImageIndex = (currentImageIndex + 1) % 3;
}

document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        handleInput();
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        togglePause();
    }
});

canvas.addEventListener('click', handleInput);

// Touch support for mobile
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    handleInput();
});

// ============ GAME FUNCTIONS ============
function resetGame() {
    gameState = 'playing';
    score = 0;
    bird.y = CONFIG.bird.startY;
    bird.velocity = 0;
    pipes.length = 0;
    particles.length = 0;
    frameCount = 0;
    pipeSpeed = CONFIG.pipes.speed;
    pipeGap = CONFIG.pipes.initialGap;
    gameOverScreen.classList.add('hidden');
    scoreDisplay.textContent = score;
}

function updateDifficulty() {
    // Increase speed every N points
    if (score > 0 && score % CONFIG.difficulty.speedIncreaseInterval === 0) {
        pipeSpeed = Math.min(pipeSpeed + 0.2, CONFIG.pipes.maxSpeed);
    }

    // Decrease gap every N points
    if (score > 0 && score % CONFIG.difficulty.gapDecreaseInterval === 0) {
        pipeGap = Math.max(pipeGap - CONFIG.difficulty.gapDecreaseAmount, CONFIG.pipes.minGap);
    }
}

function updateBird() {
    if (gameState !== 'playing') return;

    bird.velocity += CONFIG.bird.gravity;
    bird.y += bird.velocity;

    // Calculate rotation based on velocity
    bird.rotation = Math.min(Math.max(bird.velocity * 2, CONFIG.bird.minRotation), CONFIG.bird.maxRotation);

    // Check ground collision
    if (bird.y + bird.height > CONFIG.canvas.height - CONFIG.canvas.groundHeight) {
        endGame();
    }

    // Check ceiling collision
    if (bird.y < 0) {
        bird.y = 0;
        bird.velocity = 0;
    }
}

function drawBird() {
    ctx.save();
    ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
    ctx.rotate(bird.rotation * Math.PI / 180);

    // Draw character image if loaded
    if (imagesLoaded === 3 && characterImages[currentImageIndex].complete) {
        ctx.drawImage(
            characterImages[currentImageIndex],
            -bird.width / 2,
            -bird.height / 2,
            bird.width,
            bird.height
        );
    } else {
        // Fallback: draw a blue circle if images aren't loaded yet
        ctx.fillStyle = '#4169E1';
        ctx.beginPath();
        ctx.arc(0, 0, bird.width / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function createPipe() {
    const minHeight = CONFIG.pipes.minHeight;
    const maxHeight = CONFIG.canvas.height - CONFIG.canvas.groundHeight - pipeGap - CONFIG.pipes.minHeight;
    const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;

    pipes.push({
        x: CONFIG.canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + pipeGap,
        scored: false
    });
}

function updatePipes() {
    if (gameState !== 'playing') return;

    // Create new pipes
    if (frameCount % CONFIG.pipes.spawnInterval === 0) {
        createPipe();
    }

    // Update existing pipes
    for (let i = pipes.length - 1; i >= 0; i--) {
        pipes[i].x -= pipeSpeed;

        // Check if bird scored
        if (!pipes[i].scored && pipes[i].x + CONFIG.pipes.width < bird.x) {
            pipes[i].scored = true;
            score++;
            scoreDisplay.textContent = score;
            sounds.score();

            // Update difficulty at specific score thresholds
            updateDifficulty();

            // Visual feedback for scoring
            createParticles(bird.x + bird.width / 2, bird.y + bird.height / 2, 12, '#FFD700');
        }

        // Remove off-screen pipes
        if (pipes[i].x + CONFIG.pipes.width < 0) {
            pipes.splice(i, 1);
        }

        // Check collision
        if (checkCollision(pipes[i])) {
            endGame();
        }
    }
}

function drawPipes() {
    pipes.forEach(pipe => {
        // Draw top pipe
        ctx.fillStyle = CONFIG.colors.pipe;
        ctx.strokeStyle = CONFIG.colors.pipeStroke;
        ctx.lineWidth = 3;

        ctx.fillRect(pipe.x, 0, CONFIG.pipes.width, pipe.topHeight);
        ctx.strokeRect(pipe.x, 0, CONFIG.pipes.width, pipe.topHeight);

        // Top pipe cap
        ctx.fillRect(
            pipe.x - CONFIG.pipes.capExtension,
            pipe.topHeight - CONFIG.pipes.capHeight,
            CONFIG.pipes.width + CONFIG.pipes.capExtension * 2,
            CONFIG.pipes.capHeight
        );
        ctx.strokeRect(
            pipe.x - CONFIG.pipes.capExtension,
            pipe.topHeight - CONFIG.pipes.capHeight,
            CONFIG.pipes.width + CONFIG.pipes.capExtension * 2,
            CONFIG.pipes.capHeight
        );

        // Draw bottom pipe
        const bottomHeight = CONFIG.canvas.height - CONFIG.canvas.groundHeight - pipe.bottomY;
        ctx.fillRect(pipe.x, pipe.bottomY, CONFIG.pipes.width, bottomHeight);
        ctx.strokeRect(pipe.x, pipe.bottomY, CONFIG.pipes.width, bottomHeight);

        // Bottom pipe cap
        ctx.fillRect(
            pipe.x - CONFIG.pipes.capExtension,
            pipe.bottomY,
            CONFIG.pipes.width + CONFIG.pipes.capExtension * 2,
            CONFIG.pipes.capHeight
        );
        ctx.strokeRect(
            pipe.x - CONFIG.pipes.capExtension,
            pipe.bottomY,
            CONFIG.pipes.width + CONFIG.pipes.capExtension * 2,
            CONFIG.pipes.capHeight
        );
    });
}

function checkCollision(pipe) {
    // Use circular collision detection for more accurate hitbox
    const birdCenterX = bird.x + bird.width / 2;
    const birdCenterY = bird.y + bird.height / 2;
    const birdRadius = CONFIG.bird.radius;

    // Check if bird is in pipe's x range (with some tolerance)
    if (bird.x + bird.width > pipe.x && bird.x < pipe.x + CONFIG.pipes.width) {
        // Check top pipe collision
        if (birdCenterY - birdRadius < pipe.topHeight) {
            // Circular collision with top pipe
            if (birdCenterX > pipe.x && birdCenterX < pipe.x + CONFIG.pipes.width) {
                return true; // Direct vertical collision
            }
            // Check corner collision with circular hitbox
            const cornerX = birdCenterX < pipe.x + CONFIG.pipes.width / 2 ? pipe.x : pipe.x + CONFIG.pipes.width;
            const cornerY = pipe.topHeight;
            const distX = birdCenterX - cornerX;
            const distY = birdCenterY - cornerY;
            if (distX * distX + distY * distY < birdRadius * birdRadius) {
                return true;
            }
        }

        // Check bottom pipe collision
        if (birdCenterY + birdRadius > pipe.bottomY) {
            // Circular collision with bottom pipe
            if (birdCenterX > pipe.x && birdCenterX < pipe.x + CONFIG.pipes.width) {
                return true; // Direct vertical collision
            }
            // Check corner collision with circular hitbox
            const cornerX = birdCenterX < pipe.x + CONFIG.pipes.width / 2 ? pipe.x : pipe.x + CONFIG.pipes.width;
            const cornerY = pipe.bottomY;
            const distX = birdCenterX - cornerX;
            const distY = birdCenterY - cornerY;
            if (distX * distX + distY * distY < birdRadius * birdRadius) {
                return true;
            }
        }
    }
    return false;
}

function drawGround() {
    // Ground
    ctx.fillStyle = CONFIG.colors.ground;
    ctx.fillRect(0, CONFIG.canvas.height - CONFIG.canvas.groundHeight, CONFIG.canvas.width, CONFIG.canvas.groundHeight);

    // Grass strip
    ctx.fillStyle = CONFIG.colors.grass;
    ctx.fillRect(0, CONFIG.canvas.height - CONFIG.canvas.groundHeight, CONFIG.canvas.width, 10);
}

function drawBackground() {
    // Use cached background if available
    if (backgroundCached && backgroundCanvas) {
        ctx.drawImage(backgroundCanvas, 0, 0);
    } else {
        // Fallback to direct drawing
        ctx.fillStyle = CONFIG.colors.sky;
        ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

        // Clouds
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(80, 100, 30, 0, Math.PI * 2);
        ctx.arc(110, 90, 40, 0, Math.PI * 2);
        ctx.arc(140, 100, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(280, 150, 25, 0, Math.PI * 2);
        ctx.arc(305, 145, 35, 0, Math.PI * 2);
        ctx.arc(330, 150, 25, 0, Math.PI * 2);
        ctx.fill();
    }
}

function endGame() {
    gameState = 'gameOver';

    // Play hit sound
    sounds.hit();

    // Create death particles
    createParticles(bird.x + bird.width / 2, bird.y + bird.height / 2, 20, '#FF6B6B');

    // Update best score
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('bestScore', bestScore);
    }

    finalScoreDisplay.textContent = score;
    bestScoreDisplay.textContent = bestScore;
    gameOverScreen.classList.remove('hidden');
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    particles.forEach(particle => particle.draw());
}

function drawPauseOverlay() {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);

    ctx.fillStyle = 'white';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', CONFIG.canvas.width / 2, CONFIG.canvas.height / 2 - 30);

    ctx.font = '24px Arial';
    ctx.fillText('Press P or ESC to Resume', CONFIG.canvas.width / 2, CONFIG.canvas.height / 2 + 30);
    ctx.restore();
}

// ============ GAME LOOP ============
function gameLoop() {
    // Clear canvas
    drawBackground();

    // Update game
    if (gameState === 'playing') {
        frameCount++;
        updateBird();
        updatePipes();
        updateParticles();
    } else if (gameState === 'gameOver' || gameState === 'start') {
        updateParticles();
    }

    // Draw game elements
    drawPipes();
    drawBird();
    drawGround();
    drawParticles();

    // Draw pause overlay if paused
    if (gameState === 'paused') {
        drawPauseOverlay();
    }

    requestAnimationFrame(gameLoop);
}

// Initialize and start game
cacheBackground();
gameLoop();
