// G0376: Math Sprite - a small canvas platform game.
const canvas = document.querySelector("#game-canvas");
const context = canvas ? canvas.getContext("2d") : null;
const scoreElement = document.querySelector("#score");
const messageElement = document.querySelector("#game-message");
const questionElement = document.querySelector("#math-problem");
const questionNumberElement = document.querySelector("#question-number");
const levelSelect = document.querySelector("#level-select");
const newQuestionButton = document.querySelector("#new-question-button");
const answerChoiceButtons = document.querySelectorAll(".answer-choice");
const instructionsButton = document.querySelector("#instructions-button");
const instructionsScreen = document.querySelector("#instructions-screen");
const backToGameButton = document.querySelector("#back-to-game-button");
const gameShell = document.querySelector(".game-shell");
let statusBeforeInstructions = "playing";

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const WORLD_WIDTH = 3400;
const GRAVITY = 1980;
const JUMP_VELOCITY = -720;
const MAX_FALL_SPEED = 1200;
const JUMP_BUFFER_DURATION = 0.12;
const COYOTE_DURATION = 0.1;
const LANDING_ANIMATION_DURATION = 0.16;
const RUN_ANIMATION_THRESHOLD = 24;
const MAX_MOVE_SPEED = 260;
const MOVE_ACCELERATION = 1800;
const MOVE_FRICTION = 2200;
const MAX_DELTA_TIME = 0.05;
const CAMERA_FOLLOW_SPEED = 6;
const CAMERA_FOCUS_X = GAME_WIDTH * 0.4;
const PLATFORM_CULL_MARGIN = 80;
const PLAYER_SPAWN = { x: 80, y: 420 };
const POINTS_PER_CORRECT_ANSWER = 1;
const WRONG_ANSWER_PENALTY = 1;
const QUESTION_FEEDBACK_DURATION = 1.2;

const LEVEL_SETTINGS = {
  level1: {
    operations: ["addition", "subtraction"],
    maxOperand: 10
  },
  level2: {
    operations: ["multiplication", "division"],
    maxFactor: 20,
    maxDividend: 200,
    maxDivisor: 20
  }
};
const OPERATION_SYMBOLS = {
  addition: "+",
  subtraction: "−",
  multiplication: "×",
  division: "÷"
};

function randomInteger(minimum, maximum) {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
}

function generateQuestion(level = "level1", operation) {
  if (!Object.prototype.hasOwnProperty.call(LEVEL_SETTINGS, level)) {
    throw new RangeError(`Unknown level: ${level}`);
  }

  const settings = LEVEL_SETTINGS[level];
  const selectedOperation = operation === undefined
    ? settings.operations[randomInteger(0, settings.operations.length - 1)]
    : operation;
  if (!settings.operations.includes(selectedOperation)) {
    throw new RangeError(`Operation ${selectedOperation} is not available in ${level}`);
  }

  let left;
  let right;
  let answer;

  switch (selectedOperation) {
    case "addition": {
      left = randomInteger(1, settings.maxOperand);
      right = randomInteger(1, settings.maxOperand);
      answer = left + right;
      break;
    }
    case "subtraction": {
      const firstNumber = randomInteger(1, settings.maxOperand);
      const secondNumber = randomInteger(1, settings.maxOperand);
      left = Math.max(firstNumber, secondNumber);
      right = Math.min(firstNumber, secondNumber);
      answer = left - right;
      break;
    }
    case "multiplication": {
      left = randomInteger(1, settings.maxFactor);
      right = randomInteger(1, settings.maxFactor);
      answer = left * right;
      break;
    }
    case "division": {
      right = randomInteger(1, settings.maxDivisor);
      answer = randomInteger(1, Math.floor(settings.maxDividend / right));
      left = right * answer;
      break;
    }
  }

  return {
    level,
    operation: selectedOperation,
    left,
    right,
    answer,
    text: `${left} ${OPERATION_SYMBOLS[selectedOperation]} ${right} = ?`
  };
}

function generateAnswerChoices(correctAnswer) {
  const choices = new Set([correctAnswer]);

  while (choices.size < 3) {
    const offset = randomInteger(1, 9);
    const direction = correctAnswer === 0 || Math.random() < 0.5 ? 1 : -1;
    choices.add(Math.max(0, correctAnswer + direction * offset));
  }

  const shuffledChoices = Array.from(choices);
  for (let index = shuffledChoices.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInteger(0, index);
    [shuffledChoices[index], shuffledChoices[swapIndex]] =
      [shuffledChoices[swapIndex], shuffledChoices[index]];
  }
  return shuffledChoices;
}

const keys = new Set();
const platforms = [
  { x: 0, y: 480, width: WORLD_WIDTH, height: 60 },
  { x: 135, y: 385, width: 190, height: 20 },
  { x: 390, y: 315, width: 185, height: 20 },
  { x: 650, y: 390, width: 175, height: 20 },
  { x: 760, y: 265, width: 145, height: 20 },
  { x: 1020, y: 365, width: 180, height: 20 },
  { x: 1280, y: 305, width: 180, height: 20 },
  { x: 1540, y: 380, width: 180, height: 20 },
  { x: 1800, y: 310, width: 180, height: 20 },
  { x: 2060, y: 375, width: 180, height: 20 },
  { x: 2320, y: 305, width: 180, height: 20 },
  { x: 2580, y: 370, width: 180, height: 20 },
  { x: 2840, y: 300, width: 180, height: 20 },
  { x: 3100, y: 245, width: 170, height: 20 }
];

const player = {
  x: PLAYER_SPAWN.x,
  y: PLAYER_SPAWN.y,
  width: 36,
  height: 46,
  hitbox: {
    offsetX: 4,
    offsetY: 5,
    width: 28,
    height: 39
  },
  velocityX: 0,
  velocityY: 0,
  grounded: false,
  jumpBufferTimer: 0,
  coyoteTimer: 0,
  animation: {
    state: "idle",
    elapsed: 0,
    landingTimer: 0
  }
};

const answer = {
  x: 3185,
  y: 195,
  radius: 25,
  value: 0,
  collected: false
};

const camera = { x: 0 };
const clouds = [
  { x: 70, y: 105, scale: 0.95, speed: 11 },
  { x: 350, y: 165, scale: 0.7, speed: 17 },
  { x: 660, y: 88, scale: 0.85, speed: 13 },
  { x: 900, y: 185, scale: 0.65, speed: 9 }
];
const sceneryTrees = Array.from({ length: 14 }, (_, index) => ({
  x: 60 + index * 250,
  scale: [0.75, 0.95, 0.65, 1.05][index % 4]
}));

const gameState = {
  status: "ready",
  score: 0,
  elapsedTime: 0,
  previousTimestamp: null,
  level: "level1",
  questionNumber: 0,
  questionAnswered: false,
  questionAdvanceTimer: 0,
  question: null
};

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  gradient.addColorStop(0, "#76d5ff");
  gradient.addColorStop(0.7, "#b8efff");
  gradient.addColorStop(1, "#e4f8d4");
  context.fillStyle = gradient;
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  drawMountainLayer(0.12, 405, 145, "#a9d8bd");
  drawMountainLayer(0.24, 430, 105, "#83c99c");
  drawSun();

  drawMovingClouds();
  drawSceneryTrees();
}

function drawMountainLayer(scrollFactor, baseY, peakHeight, color) {
  const tileWidth = 720;
  const offset = -((camera.x * scrollFactor) % tileWidth);
  context.fillStyle = color;

  for (let x = offset - tileWidth; x < GAME_WIDTH + tileWidth; x += tileWidth) {
    context.beginPath();
    context.moveTo(x, baseY);
    context.lineTo(x + 115, baseY - peakHeight * 0.5);
    context.lineTo(x + 205, baseY - 18);
    context.lineTo(x + 365, baseY - peakHeight);
    context.lineTo(x + 535, baseY - 24);
    context.lineTo(x + 630, baseY - peakHeight * 0.68);
    context.lineTo(x + tileWidth, baseY);
    context.lineTo(x + tileWidth, GAME_HEIGHT);
    context.lineTo(x, GAME_HEIGHT);
    context.closePath();
    context.fill();

    context.fillStyle = "rgba(255, 255, 255, 0.68)";
    context.beginPath();
    context.moveTo(x + 365, baseY - peakHeight);
    context.lineTo(x + 332, baseY - peakHeight * 0.78);
    context.lineTo(x + 366, baseY - peakHeight * 0.84);
    context.lineTo(x + 398, baseY - peakHeight * 0.76);
    context.closePath();
    context.fill();
    context.fillStyle = color;
  }
}

function drawSun() {
  context.save();
  context.translate(800 - camera.x * 0.025, 85);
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

function drawMovingClouds() {
  const cloudRange = GAME_WIDTH + 180;
  clouds.forEach((cloud) => {
    const drift = gameState.elapsedTime * cloud.speed + camera.x * 0.08;
    const x = ((cloud.x - drift) % cloudRange + cloudRange) % cloudRange - 90;
    drawCloud(x, cloud.y, cloud.scale);
  });
}

function drawSceneryTrees() {
  sceneryTrees.forEach((tree, index) => {
    const parallax = index % 2 === 0 ? 0.42 : 0.58;
    const screenX = tree.x - camera.x * parallax;
    if (screenX < -55 || screenX > GAME_WIDTH + 55) return;
    drawTree(screenX, 480, tree.scale);
  });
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
    const platformRight = platform.x + platform.width;
    const viewLeft = camera.x - PLATFORM_CULL_MARGIN;
    const viewRight = camera.x + GAME_WIDTH + PLATFORM_CULL_MARGIN;
    if (platformRight < viewLeft || platform.x > viewRight) return;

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
  const colors = ["#ff86a3", "#ffe16d", "#fff5e3"];
  const firstFlower = Math.ceil(Math.max(ground.x, camera.x - 20) / 210) * 210;
  const lastFlower = Math.min(ground.x + ground.width, camera.x + GAME_WIDTH + 20);

  for (let x = firstFlower; x <= lastFlower; x += 210) {
    const flowerIndex = Math.floor(x / 210);
    const y = ground.y - (flowerIndex % 2 === 0 ? 8 : 5);
    context.strokeStyle = "#389963";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, ground.y);
    context.lineTo(x, y + 3);
    context.stroke();
    context.fillStyle = colors[flowerIndex % colors.length];
    context.beginPath();
    context.arc(x, y, 4, 0, Math.PI * 2);
    context.arc(x - 4, y + 3, 3, 0, Math.PI * 2);
    context.arc(x + 4, y + 3, 3, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRoundedRect(x, y, width, height, radius) {
  const corner = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + corner, y);
  context.lineTo(x + width - corner, y);
  context.quadraticCurveTo(x + width, y, x + width, y + corner);
  context.lineTo(x + width, y + height - corner);
  context.quadraticCurveTo(x + width, y + height, x + width - corner, y + height);
  context.lineTo(x + corner, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - corner);
  context.lineTo(x, y + corner);
  context.quadraticCurveTo(x, y, x + corner, y);
  context.closePath();
}

function drawPlayer() {
  const animation = player.animation;
  const phase = animation.elapsed;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let stride = 0;
  let armSwing = 0;

  if (animation.state === "idle") {
    offsetY = Math.sin(phase * 3.2) * 1.2;
  } else if (animation.state === "running") {
    stride = Math.sin(phase * 15) * 2.5;
    armSwing = Math.sin(phase * 15) * 3;
    offsetY = -Math.abs(Math.sin(phase * 15)) * 2.2;
    scaleX = 1 + Math.cos(phase * 15) * 0.035;
    scaleY = 1 - Math.abs(Math.sin(phase * 15)) * 0.04;
    rotation = Math.sin(phase * 15) * 0.025;
  } else if (animation.state === "jumping") {
    scaleX = 0.94;
    scaleY = 1.08;
    rotation = -0.04;
    armSwing = -3;
  } else if (animation.state === "falling") {
    scaleX = 1.05;
    scaleY = 0.94;
    rotation = 0.04;
    armSwing = 3;
  } else if (animation.state === "landing") {
    const squash = animation.landingTimer / LANDING_ANIMATION_DURATION;
    scaleX = 1 + squash * 0.12;
    scaleY = 1 - squash * 0.16;
  }

  context.save();
  context.lineJoin = "round";
  context.fillStyle = "rgba(67, 93, 73, 0.2)";
  context.beginPath();
  context.ellipse(player.x + player.width / 2, player.y + 44, 14, 3, 0, 0, Math.PI * 2);
  context.fill();

  context.translate(
    player.x + player.width / 2,
    player.y + player.height / 2 + offsetY
  );
  context.rotate(rotation);
  context.scale(scaleX, scaleY);
  context.translate(-player.width / 2, -player.height / 2);

  const x = 0;
  const y = 0;

  context.fillStyle = "#a65f3a";
  drawRoundedRect(x + 2, y + 20 + armSwing, 8, 11, 4);
  context.fill();
  context.strokeStyle = "#895034";
  context.lineWidth = 1.5;
  context.stroke();
  drawRoundedRect(x + 26, y + 20 - armSwing, 8, 11, 4);
  context.fillStyle = "#a65f3a";
  context.fill();
  context.stroke();

  context.fillStyle = "#ee795d";
  drawRoundedRect(x + 4 + stride, y + 39, 13, 7, 4);
  context.fill();
  drawRoundedRect(x + 19 - stride, y + 39, 13, 7, 4);
  context.fill();

  context.fillStyle = "#a65f3a";
  drawRoundedRect(x + 1, y + 3, 34, 41, 12);
  context.fill();
  context.fillStyle = "#ffd35f";
  drawRoundedRect(x + 3, y + 4, 30, 37, 11);
  context.fill();
  context.strokeStyle = "#a65f3a";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#fff09a";
  drawRoundedRect(x + 6, y + 8, 9, 4, 2);
  context.fill();

  context.strokeStyle = "#418c63";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + 18, y + 5);
  context.lineTo(x + 18, y + 1);
  context.stroke();
  context.fillStyle = "#58be7b";
  context.beginPath();
  context.ellipse(x + 21, y + 1, 5, 2.5, -0.5, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#fff";
  context.beginPath();
  const eyeHeight = animation.state === "idle" && phase % 3.5 > 3.35 ? 1.3 : 5.5;
  context.ellipse(x + 12, y + 18, 4.5, eyeHeight, 0, 0, Math.PI * 2);
  context.ellipse(x + 24, y + 18, 4.5, eyeHeight, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#35486b";
  context.beginPath();
  context.arc(x + 13, y + 19, 2.4, 0, Math.PI * 2);
  context.arc(x + 25, y + 19, 2.4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(x + 13.5, y + 18.5, 0.8, 0, Math.PI * 2);
  context.arc(x + 25.5, y + 18.5, 0.8, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#f18c87";
  context.beginPath();
  context.arc(x + 7, y + 26, 3, 0, Math.PI * 2);
  context.arc(x + 29, y + 26, 3, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#965839";
  context.lineWidth = 1.8;
  context.beginPath();
  context.arc(x + 18, y + 25, 4, 0.2, Math.PI - 0.2);
  context.stroke();

  context.fillStyle = "#50b98a";
  drawRoundedRect(x + 9, y + 32, 18, 7, 3);
  context.fill();
  context.fillStyle = "#fff09a";
  context.font = "bold 7px Trebuchet MS, Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("+", x + 18, y + 35.5);
  context.restore();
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

function getPlayerHitbox() {
  return {
    x: player.x + player.hitbox.offsetX,
    y: player.y + player.hitbox.offsetY,
    width: player.hitbox.width,
    height: player.hitbox.height
  };
}

function resetPlayer() {
  player.x = PLAYER_SPAWN.x;
  player.y = PLAYER_SPAWN.y;
  player.velocityX = 0;
  player.velocityY = 0;
  player.grounded = false;
  player.jumpBufferTimer = 0;
  player.coyoteTimer = 0;
  player.animation.state = "idle";
  player.animation.elapsed = 0;
  player.animation.landingTimer = 0;
}

function startNewQuestion() {
  const question = generateQuestion(gameState.level);
  gameState.question = question;
  gameState.questionNumber += 1;
  questionNumberElement.textContent = String(gameState.questionNumber).padStart(2, "0");
  questionElement.textContent = question.text;
  answer.value = question.answer;
  answer.collected = false;
  gameState.questionAnswered = false;
  gameState.questionAdvanceTimer = 0;
  const choices = generateAnswerChoices(question.answer);
  answerChoiceButtons.forEach((button, index) => {
    button.dataset.answer = String(choices[index]);
    button.textContent = String(choices[index]);
    button.setAttribute("aria-label", `Answer option ${index + 1}: ${choices[index]}`);
    button.classList.remove("is-correct", "is-incorrect");
    button.disabled = false;
  });
  keys.clear();
  resetPlayer();
  camera.x = 0;
  setGameStatus("playing", "Choose an answer or find the matching orb!");
}

function handleLevelChange() {
  gameState.level = levelSelect.value;
  startNewQuestion();
}

function showInstructions() {
  if (!instructionsScreen.hidden) return;

  statusBeforeInstructions = gameState.status;
  gameState.status = "instructions";
  keys.clear();
  player.jumpBufferTimer = 0;
  gameShell.classList.add("instructions-open");
  instructionsScreen.hidden = false;
  instructionsButton.setAttribute("aria-expanded", "true");
  backToGameButton.focus();
}

function returnToGame() {
  if (instructionsScreen.hidden) return;

  instructionsScreen.hidden = true;
  gameShell.classList.remove("instructions-open");
  gameState.status = statusBeforeInstructions;
  keys.clear();
  instructionsButton.setAttribute("aria-expanded", "false");
  instructionsButton.focus();
}

function selectAnswer(button) {
  if (gameState.status !== "playing" || gameState.questionAnswered || button.disabled) return;

  if (Number(button.dataset.answer) === answer.value) {
    completeQuestion();
    return;
  }

  gameState.questionAnswered = true;
  answer.collected = true;
  gameState.score = Math.max(0, gameState.score - WRONG_ANSWER_PENALTY);
  scoreElement.textContent = String(gameState.score);
  button.classList.add("is-incorrect");
  answerChoiceButtons.forEach((choiceButton) => {
    choiceButton.disabled = true;
    if (Number(choiceButton.dataset.answer) === answer.value) {
      choiceButton.classList.add("is-correct");
    }
  });
  gameState.questionAdvanceTimer = QUESTION_FEEDBACK_DURATION;
  setGameStatus(
    "playing",
    `Incorrect! -${WRONG_ANSWER_PENALTY} point penalty. Next question soon!`
  );
}

function updateHorizontalMovement(deltaTime) {
  const movingLeft = keys.has("ArrowLeft") || keys.has("a");
  const movingRight = keys.has("ArrowRight") || keys.has("d");
  const direction = Number(movingRight) - Number(movingLeft);

  if (direction !== 0) {
    player.velocityX += direction * MOVE_ACCELERATION * deltaTime;
    player.velocityX = Math.max(
      -MAX_MOVE_SPEED,
      Math.min(MAX_MOVE_SPEED, player.velocityX)
    );
  } else {
    const friction = MOVE_FRICTION * deltaTime;
    if (Math.abs(player.velocityX) <= friction) {
      player.velocityX = 0;
    } else {
      player.velocityX -= Math.sign(player.velocityX) * friction;
    }
  }

  movePlayerHorizontally(player.velocityX * deltaTime);
}

function movePlayerHorizontally(deltaX) {
  if (deltaX === 0) return;

  const hitbox = getPlayerHitbox();
  let allowedDelta = deltaX;
  let hitPlatformSide = false;

  platforms.forEach((platform) => {
    const platformRight = platform.x + platform.width;
    const overlapsVertically = hitbox.y < platform.y + platform.height &&
      hitbox.y + hitbox.height > platform.y;
    if (!overlapsVertically) return;

    if (deltaX > 0 && hitbox.x + hitbox.width <= platform.x &&
      hitbox.x + hitbox.width + deltaX > platform.x) {
      allowedDelta = Math.min(allowedDelta, platform.x - hitbox.x - hitbox.width);
      hitPlatformSide = true;
    } else if (deltaX < 0 && hitbox.x >= platformRight &&
      hitbox.x + deltaX < platformRight) {
      allowedDelta = Math.max(allowedDelta, platformRight - hitbox.x);
      hitPlatformSide = true;
    }
  });

  const maxPlayerX = Math.max(0, WORLD_WIDTH - player.width);
  const nextX = player.x + allowedDelta;
  if (nextX < 0) {
    player.x = 0;
    if (player.velocityX < 0) player.velocityX = 0;
  } else if (nextX > maxPlayerX) {
    player.x = maxPlayerX;
    if (player.velocityX > 0) player.velocityX = 0;
  } else {
    player.x = nextX;
  }

  if (hitPlatformSide) player.velocityX = 0;
}

function resolveVerticalCollisions(previousTop, previousBottom, deltaY, wasGrounded) {
  if (deltaY === 0) return;
  const hitbox = getPlayerHitbox();
  let collisionPlatform = null;

  if (deltaY > 0) {
    const currentBottom = hitbox.y + hitbox.height;
    platforms.forEach((platform) => {
      const crossedTop = previousBottom <= platform.y && currentBottom >= platform.y;
      const overlapsHorizontally = hitbox.x + hitbox.width > platform.x &&
        hitbox.x < platform.x + platform.width;
      if (crossedTop && overlapsHorizontally &&
        (!collisionPlatform || platform.y < collisionPlatform.y)) {
        collisionPlatform = platform;
      }
    });

    if (!collisionPlatform) return;
    player.y = collisionPlatform.y - player.hitbox.offsetY - player.hitbox.height;
    player.velocityY = 0;
    player.grounded = true;
    player.coyoteTimer = COYOTE_DURATION;
    if (!wasGrounded) player.animation.landingTimer = LANDING_ANIMATION_DURATION;
    return;
  }

  const currentTop = hitbox.y;
  platforms.forEach((platform) => {
    const platformBottom = platform.y + platform.height;
    const crossedBottom = previousTop >= platformBottom && currentTop <= platformBottom;
    const overlapsHorizontally = hitbox.x + hitbox.width > platform.x &&
      hitbox.x < platform.x + platform.width;
    if (crossedBottom && overlapsHorizontally &&
      (!collisionPlatform || platformBottom > collisionPlatform.y + collisionPlatform.height)) {
      collisionPlatform = platform;
    }
  });

  if (!collisionPlatform) return;
  player.y = collisionPlatform.y + collisionPlatform.height - player.hitbox.offsetY;
  player.velocityY = 0;
  player.grounded = false;
}

function consumeBufferedJump() {
  const canJump = player.grounded || player.coyoteTimer > 0;
  if (player.jumpBufferTimer <= 0 || !canJump) return;

  player.velocityY = JUMP_VELOCITY;
  player.grounded = false;
  player.jumpBufferTimer = 0;
  player.coyoteTimer = 0;
  player.animation.landingTimer = 0;
}

function updatePlayer(deltaTime) {
  const wasGrounded = player.grounded;
  player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - deltaTime);
  if (player.grounded) {
    player.coyoteTimer = COYOTE_DURATION;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - deltaTime);
  }
  consumeBufferedJump();

  updateHorizontalMovement(deltaTime);

  const previousHitbox = getPlayerHitbox();
  const previousTop = previousHitbox.y;
  const previousBottom = previousHitbox.y + player.hitbox.height;
  player.velocityY = Math.min(
    MAX_FALL_SPEED,
    player.velocityY + GRAVITY * deltaTime
  );
  const deltaY = player.velocityY * deltaTime;
  player.y += deltaY;
  player.grounded = false;
  resolveVerticalCollisions(previousTop, previousBottom, deltaY, wasGrounded);
  consumeBufferedJump();

  if (player.y > GAME_HEIGHT) {
    resetPlayer();
    setGameStatus("playing", "Try again — you can do it!");
  }
}

function updateCamera(deltaTime) {
  const maxCameraX = Math.max(0, WORLD_WIDTH - GAME_WIDTH);
  const targetX = Math.max(0, Math.min(maxCameraX, player.x - CAMERA_FOCUS_X));
  const followAmount = 1 - Math.exp(-CAMERA_FOLLOW_SPEED * deltaTime);
  camera.x += (targetX - camera.x) * followAmount;
  camera.x = Math.max(0, Math.min(maxCameraX, camera.x));
}

function updatePlayerAnimation(deltaTime) {
  const animation = player.animation;
  animation.landingTimer = Math.max(0, animation.landingTimer - deltaTime);

  let nextState;
  if (player.grounded && animation.landingTimer > 0) {
    nextState = "landing";
  } else if (!player.grounded) {
    nextState = player.velocityY < 0 ? "jumping" : "falling";
  } else if (Math.abs(player.velocityX) > RUN_ANIMATION_THRESHOLD) {
    nextState = "running";
  } else {
    nextState = "idle";
  }

  if (animation.state !== nextState) {
    animation.state = nextState;
    animation.elapsed = 0;
  } else {
    animation.elapsed += deltaTime;
  }
}

function setGameStatus(status, message) {
  gameState.status = status;
  messageElement.textContent = message;
}

function completeQuestion() {
  if (gameState.questionAnswered) return;

  gameState.questionAnswered = true;
  answer.collected = true;
  gameState.score += POINTS_PER_CORRECT_ANSWER;
  scoreElement.textContent = String(gameState.score);
  answerChoiceButtons.forEach((button) => {
    button.disabled = true;
    if (Number(button.dataset.answer) === answer.value) {
      button.classList.add("is-correct");
    }
  });
  gameState.questionAdvanceTimer = QUESTION_FEEDBACK_DURATION;
  setGameStatus(
    "playing",
    `Correct! +${POINTS_PER_CORRECT_ANSWER} point. Next question soon!`
  );
}

function checkAnswerCollision() {
  const answerBox = {
    x: answer.x - answer.radius,
    y: answer.y - answer.radius,
    width: answer.radius * 2,
    height: answer.radius * 2
  };

  if (!gameState.questionAnswered && overlaps(getPlayerHitbox(), answerBox)) {
    completeQuestion();
  }
}

function update(deltaTime) {
  if (gameState.status === "instructions") return;

  gameState.elapsedTime += deltaTime;
  if (gameState.status === "playing") {
    updatePlayer(deltaTime);
    updateCamera(deltaTime);
    checkAnswerCollision();
  }
  if (gameState.questionAdvanceTimer > 0) {
    gameState.questionAdvanceTimer = Math.max(0, gameState.questionAdvanceTimer - deltaTime);
    if (gameState.questionAdvanceTimer === 0) startNewQuestion();
  }
  updatePlayerAnimation(deltaTime);
}

function render() {
  drawBackground();
  context.save();
  context.translate(-camera.x, 0);
  drawPlatforms();
  drawAnswer();
  drawPlayer();
  context.restore();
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
  if (gameState.status === "instructions") {
    if (event.key === "Escape") {
      returnToGame();
      event.preventDefault();
    }
    return;
  }
  if (gameState.status !== "playing") return;

  const target = event.target instanceof Element ? event.target : null;
  if (target && target.closest("select, input, textarea")) {
    return;
  }

  if (/^[1-3]$/.test(event.key)) {
    selectAnswer(answerChoiceButtons[Number(event.key) - 1]);
    event.preventDefault();
    return;
  }
  if (target && target.closest("button") &&
    (event.key === " " || event.key === "Enter")) {
    return;
  }

  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const isJumpKey = event.key === " " || event.key === "ArrowUp";
  if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(event.key)) {
    event.preventDefault();
  }

  keys.add(key);
  if (isJumpKey && !event.repeat) player.jumpBufferTimer = JUMP_BUFFER_DURATION;
}

function handleKeyUp(event) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
}

function handleWindowBlur() {
  keys.clear();
  player.velocityX = 0;
  player.jumpBufferTimer = 0;
}

function initializeGame() {
  if (!canvas || !context || !scoreElement || !messageElement ||
    !questionElement || !questionNumberElement || !levelSelect ||
    !newQuestionButton || answerChoiceButtons.length !== 3 ||
    !instructionsButton || !instructionsScreen || !backToGameButton || !gameShell) {
    if (messageElement) {
      messageElement.textContent = "Sorry, this browser cannot run the canvas game.";
    }
    return;
  }

  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  levelSelect.value = gameState.level;
  levelSelect.addEventListener("change", handleLevelChange);
  newQuestionButton.addEventListener("click", startNewQuestion);
  instructionsButton.addEventListener("click", showInstructions);
  backToGameButton.addEventListener("click", returnToGame);
  answerChoiceButtons.forEach((button) => {
    button.addEventListener("click", () => selectAnswer(button));
  });
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", handleWindowBlur);
  startNewQuestion();
  requestAnimationFrame(gameLoop);
}

initializeGame();
