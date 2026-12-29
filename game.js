// G0376: Math Sprite - a small canvas platform game.
const canvas = document.querySelector("#game-canvas");
const context = canvas ? canvas.getContext("2d") : null;
const scoreElement = document.querySelector("#score");
const messageElement = document.querySelector("#game-message");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GRAVITY = 0.55;
const MOVE_SPEED = 4.2;
const JUMP_SPEED = -12;
const MAX_DELTA_TIME = 0.05;

const keys = new Set();
const platforms = [
  { x: 0, y: 480, width: GAME_WIDTH, height: 60 },
  { x: 135, y: 385, width: 190, height: 20 },
  { x: 390, y: 315, width: 185, height: 20 },
  { x: 650, y: 390, width: 175, height: 20 },
  { x: 760, y: 265, width: 145, height: 20 }
];

const player = {
  x: 80,
  y: 420,
  width: 34,
  height: 42,
  velocityX: 0,
  velocityY: 0,
  grounded: false
};

const answer = {
  x: 815,
  y: 215,
  radius: 25,
  value: 7,
  collected: false
};

const gameState = {
  status: "ready",
  score: 0,
  elapsedTime: 0,
  previousTimestamp: null
};

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  gradient.addColorStop(0, "#76d5ff");
  gradient.addColorStop(0.7, "#b8efff");
  gradient.addColorStop(1, "#e4f8d4");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawHills();
  drawSun();

  [
    [105, 100, 1],
    [355, 155, 0.72],
    [665, 95, 0.88],
    [860, 165, 0.66]
  ].forEach(([x, y, scale]) => drawCloud(x, y, scale));

  drawTree(52, 420, 0.9);
  drawTree(920, 420, 1.15);
  drawTree(610, 445, 0.62);
}

function drawHills() {
  context.fillStyle = "#9cdda0";
  context.beginPath();
  context.moveTo(0, 375);
  context.quadraticCurveTo(180, 270, 360, 375);
  context.quadraticCurveTo(520, 455, 690, 350);
  context.quadraticCurveTo(830, 280, GAME_WIDTH, 365);
  context.lineTo(GAME_WIDTH, GAME_HEIGHT);
  context.lineTo(0, GAME_HEIGHT);
  context.closePath();
  context.fill();

  context.fillStyle = "#80ce8d";
  context.beginPath();
  context.moveTo(0, 425);
  context.quadraticCurveTo(235, 335, 455, 425);
  context.quadraticCurveTo(700, 500, GAME_WIDTH, 390);
  context.lineTo(GAME_WIDTH, GAME_HEIGHT);
  context.lineTo(0, GAME_HEIGHT);
  context.closePath();
  context.fill();
}

function drawSun() {
  context.save();
  context.translate(800, 85);
  context.strokeStyle = "rgba(255, 190, 68, 0.58)";
  context.lineWidth = 5;
  for (let ray = 0; ray < 12; ray += 1) {
    context.rotate(Math.PI / 6);
    context.beginPath();
    context.moveTo(0, -47);
    context.lineTo(0, -57);
    context.stroke();
  }
  context.beginPath();
  context.arc(0, 0, 38, 0, Math.PI * 2);
  context.fillStyle = "#ffd76b";
  context.fill();
  context.restore();
}

function drawCloud(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = "rgba(255, 255, 255, 0.92)";
  context.beginPath();
  context.ellipse(0, 8, 39, 17, 0, 0, Math.PI * 2);
  context.ellipse(-20, 1, 21, 19, 0, 0, Math.PI * 2);
  context.ellipse(3, -9, 24, 25, 0, 0, Math.PI * 2);
  context.ellipse(26, 3, 21, 18, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawTree(x, groundY, scale) {
  context.save();
  context.translate(x, groundY);
  context.scale(scale, scale);
  context.fillStyle = "#9a633d";
  context.fillRect(-7, -45, 14, 48);
  context.fillStyle = "#43b978";
  context.beginPath();
  context.arc(0, -62, 26, 0, Math.PI * 2);
  context.arc(-17, -48, 18, 0, Math.PI * 2);
  context.arc(17, -48, 18, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#70d879";
  context.beginPath();
  context.arc(-5, -68, 11, 0, Math.PI * 2);
  context.arc(15, -54, 8, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawPlatforms() {
  platforms.forEach((platform) => {
    const grassHeight = 12;
    const soilTop = platform.y + grassHeight;
    context.fillStyle = "#a9693e";
    context.fillRect(platform.x, soilTop, platform.width, platform.height - grassHeight);

    context.fillStyle = "#895332";
    context.fillRect(
      platform.x,
      platform.y + platform.height - 5,
      platform.width,
      5
    );

    context.fillStyle = "#55c96e";
    context.fillRect(platform.x, platform.y, platform.width, grassHeight);
    context.fillStyle = "#8ae56f";
    context.fillRect(platform.x, platform.y, platform.width, 4);

    for (let x = platform.x + 14; x < platform.x + platform.width - 6; x += 34) {
      context.fillStyle = "#83df73";
      context.beginPath();
      context.moveTo(x, platform.y + 1);
      context.lineTo(x + 4, platform.y - 5);
      context.lineTo(x + 7, platform.y + 1);
      context.fill();
    }

    if (platform.y === 480) drawGroundFlowers(platform);
  });
}

function drawGroundFlowers(ground) {
  const flowers = [
    [150, "#ff86a3"],
    [366, "#ffe16d"],
    [585, "#fff5e3"],
    [695, "#ff86a3"],
    [890, "#ffe16d"]
  ];

  flowers.forEach(([x, color], index) => {
    if (x < ground.x || x > ground.x + ground.width) return;
    const y = ground.y - (index % 2 === 0 ? 8 : 5);
    context.strokeStyle = "#389963";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, ground.y);
    context.lineTo(x, y + 3);
    context.stroke();
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, 4, 0, Math.PI * 2);
    context.arc(x - 4, y + 3, 3, 0, Math.PI * 2);
    context.arc(x + 4, y + 3, 3, 0, Math.PI * 2);
    context.fill();
  });
}

function drawPlayer() {
  context.fillStyle = "#d68139";
  context.fillRect(player.x - 2, player.y + 4, player.width + 4, player.height - 3);

  context.fillStyle = "#ffd35f";
  context.fillRect(player.x, player.y, player.width, player.height - 4);
  context.fillStyle = "#fff09a";
  context.fillRect(player.x + 5, player.y + 4, 8, 4);

  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(player.x + 12, player.y + 15, 5, 0, Math.PI * 2);
  context.arc(player.x + 25, player.y + 15, 5, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#35486b";
  context.beginPath();
  context.arc(player.x + 13, player.y + 16, 2.5, 0, Math.PI * 2);
  context.arc(player.x + 26, player.y + 16, 2.5, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#f18c87";
  context.beginPath();
  context.arc(player.x + 5, player.y + 23, 3, 0, Math.PI * 2);
  context.arc(player.x + 30, player.y + 23, 3, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#aa6536";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(player.x + 19, player.y + 23, 5, 0.2, Math.PI - 0.2);
  context.stroke();

  context.fillStyle = "#ee795d";
  context.fillRect(player.x + 4, player.y + player.height - 7, 11, 7);
  context.fillRect(player.x + 20, player.y + player.height - 7, 11, 7);
}

function drawAnswer() {
  if (answer.collected) return;

  context.save();
  context.shadowColor = "rgba(171, 119, 30, 0.28)";
  context.shadowBlur = 12;
  context.shadowOffsetY = 4;
  context.beginPath();
  context.arc(answer.x, answer.y, answer.radius, 0, Math.PI * 2);
  context.fillStyle = "#fff3a8";
  context.fill();
  context.shadowColor = "transparent";
  context.lineWidth = 4;
  context.strokeStyle = "#f5b848";
  context.stroke();
  context.fillStyle = "#835634";
  context.font = "bold 24px Trebuchet MS, Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(answer.value), answer.x, answer.y + 1);
  context.restore();
}

function overlaps(first, second) {
  return first.x < second.x + second.width &&
    first.x + first.width > second.x &&
    first.y < second.y + second.height &&
    first.y + first.height > second.y;
}

function updatePlayer(deltaTime) {
  const frameScale = deltaTime * 60;
  player.velocityX = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) player.velocityX = -MOVE_SPEED;
  if (keys.has("ArrowRight") || keys.has("d")) player.velocityX = MOVE_SPEED;

  player.x += player.velocityX * frameScale;
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.width, player.x));

  const previousBottom = player.y + player.height;
  player.velocityY += GRAVITY * frameScale;
  player.y += player.velocityY * frameScale;
  player.grounded = false;

  platforms.forEach((platform) => {
    const crossedPlatform = previousBottom <= platform.y &&
      player.y + player.height >= platform.y;
    const overlapsPlatform = player.x + player.width > platform.x &&
      player.x < platform.x + platform.width;

    if (player.velocityY >= 0 && crossedPlatform && overlapsPlatform) {
      player.y = platform.y - player.height;
      player.velocityY = 0;
      player.grounded = true;
    }
  });

  if (player.y > GAME_HEIGHT) {
    player.x = 80;
    player.y = 420;
    player.velocityY = 0;
    setGameStatus("playing", "Try again — you can do it!");
  }
}

function setGameStatus(status, message) {
  gameState.status = status;
  messageElement.textContent = message;
}

function checkAnswerCollision() {
  const answerBox = {
    x: answer.x - answer.radius,
    y: answer.y - answer.radius,
    width: answer.radius * 2,
    height: answer.radius * 2
  };

  if (!answer.collected && overlaps(player, answerBox)) {
    answer.collected = true;
    gameState.score += 1;
    scoreElement.textContent = String(gameState.score);
    setGameStatus("won", "Correct! Nice math!");
  }
}

function update(deltaTime) {
  if (gameState.status !== "playing") return;

  gameState.elapsedTime += deltaTime;
  updatePlayer(deltaTime);
  checkAnswerCollision();
}

function render() {
  drawBackground();
  drawPlatforms();
  drawAnswer();
  drawPlayer();
}

function calculateDeltaTime(timestamp) {
  if (gameState.previousTimestamp === null) {
    gameState.previousTimestamp = timestamp;
    return 0;
  }

  const elapsedSeconds = (timestamp - gameState.previousTimestamp) / 1000;
  gameState.previousTimestamp = timestamp;
  return Math.min(Math.max(elapsedSeconds, 0), MAX_DELTA_TIME);
}

function gameLoop(timestamp) {
  const deltaTime = calculateDeltaTime(timestamp);
  update(deltaTime);
  render();
  requestAnimationFrame(gameLoop);
}

function handleKeyDown(event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(event.key)) {
    event.preventDefault();
  }

  keys.add(key);
  if ((event.key === " " || event.key === "ArrowUp") && player.grounded) {
    player.velocityY = JUMP_SPEED;
    player.grounded = false;
  }
}

function handleKeyUp(event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
}

function initializeGame() {
  if (!canvas || !context || !scoreElement || !messageElement) {
    if (messageElement) {
      messageElement.textContent = "Sorry, this browser cannot run the canvas game.";
    }
    return;
  }

  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => keys.clear());
  setGameStatus("playing", "Collect the right number!");
  requestAnimationFrame(gameLoop);
}

initializeGame();
