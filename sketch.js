// p5.js 畫一棵會記錄答對、答錯和完成狀態的知識樹。
const answerHistory = [];
const applePositions = [
  { x: 145, y: 154 },
  { x: 265, y: 154 },
  { x: 112, y: 205 },
  { x: 308, y: 205 },
  { x: 181, y: 193 },
  { x: 237, y: 193 },
  { x: 150, y: 235 },
  { x: 270, y: 235 }
];
const leafPositions = [
  { x: 151, y: 125 },
  { x: 267, y: 123 },
  { x: 123, y: 178 },
  { x: 298, y: 174 },
  { x: 179, y: 105 },
  { x: 244, y: 104 }
];

let quizCompleted = false;

function setup() {
  const host = document.getElementById('tree-canvas');
  const canvas = createCanvas(host.clientWidth || 420, 360);
  canvas.parent(host);
  canvas.elt.setAttribute('role', 'img');
  canvas.elt.setAttribute('aria-label', '一棵依照答對題數長出紅蘋果的樹');
}

function draw() {
  background('#eaf6ff');

  const scaleFactor = min(width / 420, height / 360);
  push();
  translate((width - 420 * scaleFactor) / 2, (height - 360 * scaleFactor) / 2);
  scale(scaleFactor);

  noStroke();
  fill('#d7edbd');
  ellipse(210, 348, 440, 75);

  stroke('#79502f');
  strokeCap(ROUND);
  noFill();
  strokeWeight(24);
  line(210, 345, 210, 156);
  strokeWeight(15);
  line(210, 245, 128, 174);
  line(210, 230, 294, 168);
  line(210, 201, 168, 138);
  line(210, 201, 252, 138);
  line(128, 174, 111, 150);
  line(294, 168, 315, 145);
  line(168, 138, 158, 116);
  line(252, 138, 263, 115);

  noStroke();
  fill('#8b6a45');
  rect(0, 340, 420, 20);
  fill('#7ab85b');
  ellipse(210, 348, 440, 52);

  // 答對：綠葉與紅蘋果；答錯：棕色枯葉。
  answerHistory.forEach(function (answer, index) {
    if (answer.correct) {
      drawLeaf(leafPositions[index % leafPositions.length], true);
      drawApple(answer.appleIndex);
    } else {
      drawLeaf(leafPositions[index % leafPositions.length], false);
    }
  });

  if (quizCompleted) drawFlowers();

  pop();
}

function drawLeaf(position, isGreen) {
  push();
  translate(position.x, position.y);
  noStroke();
  fill(isGreen ? '#3e9e50' : '#9a6a3c');
  ellipse(-5, 0, 20, 9);
  ellipse(5, 0, 20, 9);
  stroke(isGreen ? '#26743a' : '#704829');
  strokeWeight(1.5);
  line(-10, 0, 10, 0);
  pop();
}

function drawApple(appleIndex) {
  const base = applePositions[appleIndex % applePositions.length];
  const layer = floor(appleIndex / applePositions.length);
  const x = base.x + (layer % 2 === 0 ? 0 : (appleIndex % 2 === 0 ? -12 : 12));
  const y = base.y - layer * 13;

  push();
  translate(x, y);
  noStroke();
  fill('#c62828');
  ellipse(0, 3, 25, 23);
  ellipse(-6, -2, 12, 14);
  ellipse(6, -2, 12, 14);
  stroke('#68452b');
  strokeWeight(2);
  line(0, -9, 1, -15);
  noStroke();
  fill('#4d9b45');
  ellipse(6, -13, 9, 5);
  pop();
}

function drawFlowers() {
  const flowerPositions = [
    { x: 150, y: 145 }, { x: 270, y: 145 },
    { x: 125, y: 190 }, { x: 295, y: 188 },
    { x: 210, y: 110 }
  ];
  flowerPositions.forEach(function (position) {
    push();
    translate(position.x, position.y);
    noStroke();
    fill('#ffb6cf');
    for (let angle = 0; angle < 360; angle += 72) {
      push();
      rotate(radians(angle));
      ellipse(0, -7, 8, 13);
      pop();
    }
    fill('#f7d64a');
    ellipse(0, 0, 7, 7);
    pop();
  });
}

function formatClockTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(date);
}

function onAnswer(questionNumber, isCorrect, answeredAt, durationSeconds) {
  if (answerHistory.some(function (item) {
    return item.questionNumber === questionNumber;
  })) return;

  const answer = {
    questionNumber: questionNumber,
    correct: isCorrect,
    answeredAt: answeredAt || new Date().toISOString(),
    durationSeconds: durationSeconds,
    appleIndex: answerHistory.filter(function (item) { return item.correct; }).length
  };
  answerHistory.push(answer);

  const emptyRow = document.getElementById('empty-record');
  if (emptyRow) emptyRow.remove();

  const row = document.createElement('tr');
  const questionCell = document.createElement('td');
  const resultCell = document.createElement('td');
  const timeCell = document.createElement('td');
  const durationCell = document.createElement('td');

  questionCell.textContent = String(questionNumber);
  resultCell.textContent = isCorrect ? '答對' : '答錯';
  resultCell.className = isCorrect ? 'answer-correct' : 'answer-incorrect';
  timeCell.textContent = formatClockTime(answer.answeredAt);
  durationCell.textContent = Number.isFinite(durationSeconds)
    ? durationSeconds.toFixed(1) + ' 秒'
    : '未提供';

  row.append(questionCell, resultCell, timeCell, durationCell);
  document.getElementById('answer-records').appendChild(row);

  const correctCount = answerHistory.filter(function (item) { return item.correct; }).length;
  document.getElementById('tree-status').textContent =
    '答對 ' + correctCount + ' 題，樹上有 ' + correctCount + ' 顆蘋果。';
  document.getElementById('record-count').textContent =
    '已記錄 ' + answerHistory.length + ' 次作答。';
  const exportButton = document.getElementById('export-csv');
  if (exportButton) exportButton.disabled = answerHistory.length === 0;

  const total = Number(window.currentQuestionTotal);
  if (Number.isInteger(total) && total > 0 && answerHistory.length >= total) {
    quizCompleted = true;
  }
  redraw();
}

function resetAnswers() {
  answerHistory.length = 0;
  quizCompleted = false;

  const records = document.getElementById('answer-records');
  records.replaceChildren();

  const emptyRow = document.createElement('tr');
  emptyRow.id = 'empty-record';
  const emptyCell = document.createElement('td');
  emptyCell.colSpan = 4;
  emptyCell.textContent = '完成第一題後，紀錄會顯示在這裡。';
  emptyRow.appendChild(emptyCell);
  records.appendChild(emptyRow);

  document.getElementById('tree-status').textContent = '答對 0 題，樹上有 0 顆蘋果。';
  document.getElementById('record-count').textContent = '目前還沒有作答紀錄。';
  const exportButton = document.getElementById('export-csv');
  if (exportButton) exportButton.disabled = true;
  redraw();
}

function exportAnswersToCsv() {
  if (answerHistory.length === 0) return;
  const rows = [
    ['題數', '答對與否', '作答時間', '答題用時（秒）'],
    ...answerHistory.map(function (answer) {
      return [
        answer.questionNumber,
        answer.correct ? '答對' : '答錯',
        formatClockTime(answer.answeredAt),
        Number.isFinite(answer.durationSeconds) ? answer.durationSeconds.toFixed(1) : ''
      ];
    })
  ];
  const csv = '\ufeff' + rows.map(function (row) {
    return row.map(function (value) {
      return '"' + String(value).replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'h5p-answer-records.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

document.getElementById('export-csv').addEventListener('click', exportAnswersToCsv);

window.onAnswer = onAnswer;
window.resetAnswers = resetAnswers;

function windowResized() {
  const host = document.getElementById('tree-canvas');
  if (host && host.clientWidth > 0) {
    resizeCanvas(host.clientWidth, 360);
  }
}
