const canvas = document.getElementById('tetris-canvas');
const context = canvas.getContext('2d');
context.scale(30, 30);

const nextCanvas = document.getElementById('next-canvas');
const nextContext = nextCanvas.getContext('2d');
nextContext.scale(30, 30);

function createMatrix(w, h) {
    const matrix = [];
    while (h--) {
        matrix.push(new Array(w).fill(0));
    }
    return matrix;
}

function createPiece(type) {
    if (type === 'T') { return [[0, 0, 0], [1, 1, 1], [0, 1, 0]]; }
    else if (type === 'O') { return [[2, 2], [2, 2]]; }
    else if (type === 'L') { return [[0, 3, 0], [0, 3, 0], [0, 3, 3]]; }
    else if (type === 'J') { return [[0, 4, 0], [0, 4, 0], [4, 4, 0]]; }
    else if (type === 'I') { return [[0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0], [0, 5, 0, 0]]; }
    else if (type === 'S') { return [[0, 6, 6], [6, 6, 0], [0, 0, 0]]; }
    else if (type === 'Z') { return [[7, 7, 0], [0, 7, 7], [0, 0, 0]]; }
}

const arena = createMatrix(10, 20);
const colors = [null, '#FF0D72', '#0DC2FF', '#0DFF72', '#F538FF', '#FF8E0D', '#FFE138', '#3877FF'];

const player = { pos: {x: 0, y: 0}, matrix: null };

let nextPiece = null;
let dropCounter = 0;
let dropInterval = 1000; 
let lastTime = 0;
let score = 0;
let highScore = localStorage.getItem('tetrisHighScore') || 0;
let isGameOver = false;
let isHelpOpen = false;
let isShareOpen = false;

function drawMatrix(matrix, offset, ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                ctx.fillStyle = colors[value];
                ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function drawNext() {
    nextContext.fillStyle = '#000000';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const offsetVal = nextPiece.length === 4 ? 0 : (nextPiece.length === 2 ? 1 : 0.5);
    drawMatrix(nextPiece, {x: offsetVal, y: offsetVal}, nextContext);
}

function draw() {
    context.fillStyle = '#000000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(arena, {x: 0, y: 0}, context);
    drawMatrix(player.matrix, player.pos, context);
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                arena[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function playerDrop() {
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        playerReset();
        arenaSweep();
        updateScore();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(arena, player)) {
        player.pos.x -= dir;
    }
}

function playerReset() {
    const pieces = 'ILJOTSZ';
    if (nextPiece === null) {
        nextPiece = createPiece(pieces[pieces.length * Math.random() | 0]);
    }
    player.matrix = nextPiece;
    nextPiece = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = (arena[0].length / 2 | 0) - (player.matrix[0].length / 2 | 0);
    
    if (collide(arena, player)) {
        isGameOver = true;
        document.getElementById('game-over-screen').style.display = 'flex';
    }
    drawNext();
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function arenaSweep() {
    let rowCount = 1;
    outer: for (let y = arena.length - 1; y > 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) { continue outer; }
        }
        const row = arena.splice(y, 1)[0].fill(0);
        arena.unshift(row);
        ++y;
        score += rowCount * 10;
        rowCount *= 2;
    }
}

function updateScore() {
    document.getElementById('score').innerText = score;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('tetrisHighScore', highScore);
        document.getElementById('high-score').innerText = highScore;
    }
}

function update(time = 0) {
    if (isGameOver || isHelpOpen || isShareOpen) return;
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }
    draw();
    requestAnimationFrame(update);
}

function resetGame() {
    arena.forEach(row => row.fill(0));
    score = 0;
    updateScore();
    isGameOver = false;
    document.getElementById('game-over-screen').style.display = 'none';
    nextPiece = null;
    playerReset(); 
    requestAnimationFrame((time) => {
        lastTime = time;
        dropCounter = 0;
        update(time);
    });
}

// Pemantau interaksi papan ketik
document.addEventListener('keydown', event => {
    if (isGameOver || isHelpOpen || isShareOpen) return;
    if (event.keyCode === 37) { playerMove(-1); } 
    else if (event.keyCode === 39) { playerMove(1); } 
    else if (event.keyCode === 40) { playerDrop(); } 
    else if (event.keyCode === 38) { playerRotate(1); }
});

// Pemantau interaksi tombol pada layar
document.getElementById('btn-left').addEventListener('click', () => { if (!isGameOver && !isHelpOpen && !isShareOpen) playerMove(-1); draw(); });
document.getElementById('btn-right').addEventListener('click', () => { if (!isGameOver && !isHelpOpen && !isShareOpen) playerMove(1); draw(); });
document.getElementById('btn-down').addEventListener('click', () => { if (!isGameOver && !isHelpOpen && !isShareOpen) playerDrop(); draw(); });
document.getElementById('btn-rotate').addEventListener('click', () => { if (!isGameOver && !isHelpOpen && !isShareOpen) playerRotate(1); draw(); });

// Sistem Menu Bantuan
document.getElementById('help-btn').addEventListener('click', () => {
    isHelpOpen = true;
    document.getElementById('help-screen').style.display = 'flex';
});

document.getElementById('close-help-btn').addEventListener('click', () => {
    isHelpOpen = false;
    document.getElementById('help-screen').style.display = 'none';
    requestAnimationFrame((time) => { lastTime = time; update(time); });
});

// Sistem Menu Berbagi
document.getElementById('share-btn').addEventListener('click', () => {
    isShareOpen = true;
    document.getElementById('share-screen').style.display = 'flex';
});

document.getElementById('close-share-btn').addEventListener('click', () => {
    isShareOpen = false;
    document.getElementById('share-screen').style.display = 'none';
    requestAnimationFrame((time) => { lastTime = time; update(time); });
});

function getShareText() {
    return `Saya berhasil mencetak skor ${score} di gim Tetris! Rekor tertinggi saya adalah ${highScore}.`;
}

function getShareUrl() {
    return window.location.href;
}

document.getElementById('share-wa').addEventListener('click', () => {
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(getShareText() + ' ' + getShareUrl())}`, '_blank');
});

document.getElementById('share-fb').addEventListener('click', () => {
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getShareUrl())}`, '_blank');
});

document.getElementById('share-x').addEventListener('click', () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(getShareText())}&url=${encodeURIComponent(getShareUrl())}`, '_blank');
});

document.getElementById('share-tg').addEventListener('click', () => {
    window.open(`https://t.me/share/url?url=${encodeURIComponent(getShareUrl())}&text=${encodeURIComponent(getShareText())}`, '_blank');
});

document.getElementById('share-native').addEventListener('click', () => {
    if (navigator.share) {
        navigator.share({
            title: 'Skor Tetris Saya',
            text: getShareText(),
            url: getShareUrl()
        }).catch(error => console.log('Pembagian dibatalkan pengguna.'));
    } else {
        alert('Browser Anda tidak mendukung fitur berbagi bawaan perangkat.');
    }
});

document.getElementById('restart-btn').addEventListener('click', resetGame);
document.getElementById('high-score').innerText = highScore;

playerReset();
updateScore();
requestAnimationFrame((time) => {
    lastTime = time;
    update(time);
});