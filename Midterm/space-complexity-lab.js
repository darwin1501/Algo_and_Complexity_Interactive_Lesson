import { patterns, buildSteps } from './space-complexity-model.mjs';

const $ = id => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let key = 'constant', n = 8, steps = [], position = 0, timer = null;
let stageSignature = '', lastLiveCount = 0;

function highlightedCode(element, pattern, interactive = false) {
  element.replaceChildren();
  pattern.code.forEach((line, index) => {
    const row = document.createElement('span');
    row.className = 'code-line' + (pattern.allocations.includes(index) ? ' allocation' : '');
    row.dataset.line = index + 1;
    const tokens = /\/\/.*|\b(?:static|int|long|return|for|if|new)\b|\b\d+\b/g;
    let offset = 0;
    for (const match of line.matchAll(tokens)) {
      row.append(document.createTextNode(line.slice(offset, match.index)));
      const token = document.createElement('span');
      token.className = match[0].startsWith('//') ? 'token-comment' : /^\d/.test(match[0]) ? 'token-number' : 'token-key';
      token.textContent = match[0];
      row.append(token);
      offset = match.index + match[0].length;
    }
    row.append(document.createTextNode(line.slice(offset)));
    if (interactive) row.dataset.index = index;
    element.append(row);
  });
}

function cell(text, className = '') {
  const el = document.createElement('span');
  el.className = 'mem-cell ' + className;
  el.textContent = text;
  return el;
}

function rowOfCells(values, className) {
  const row = document.createElement('div');
  row.className = 'cell-row';
  row.append(...values.map(v => cell(v, className)));
  return row;
}

function renderInput() {
  const view = $('inputView');
  view.replaceChildren();
  const label = document.createElement('div');
  label.className = 'memory-label';
  label.textContent = key === 'constant' || key === 'linear' ? 'Input array · ' + n + ' values' : 'Input parameter';
  view.append(label);
  if (key === 'constant' || key === 'linear') {
    view.append(rowOfCells(Array.from({length:n}, (_, i) => i + 1), 'input-cell'));
  } else {
    view.append(rowOfCells(['n = ' + n], 'input-cell'));
  }
}

function removeFrame(node) {
  if (reducedMotion.matches || !node.animate) { node.remove(); return; }
  const rect = node.getBoundingClientRect();
  const ghost = node.cloneNode(true);
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position:'fixed', left:rect.left + 'px', top:rect.top + 'px',
    width:rect.width + 'px', height:rect.height + 'px', margin:'0',
    zIndex:'10', pointerEvents:'none', animation:'none'
  });
  document.body.append(ghost);
  node.remove();
  const animation = ghost.animate([{opacity:1, transform:'translateY(0)'}, {opacity:0, transform:'translateY(-12px)'}], {duration:180, easing:'ease-out'});
  animation.finished.then(() => ghost.remove(), () => ghost.remove());
}

function fadeMemory(stage) {
  if (reducedMotion.matches || !stage.animate) return;
  const rect = stage.getBoundingClientRect();
  const ghost = stage.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position:'fixed', left:rect.left + 'px', top:rect.top + 'px',
    width:rect.width + 'px', height:rect.height + 'px',
    zIndex:'10', pointerEvents:'none', overflow:'hidden'
  });
  document.body.append(ghost);
  const animation = ghost.animate([{opacity:1}, {opacity:0}], {duration:180, easing:'ease-out'});
  animation.finished.then(() => ghost.remove(), () => ghost.remove());
}

function renderMemory(step) {
  const stage = $('memory');
  const isStack = patterns[key].unit === 'stack frames';
  if (lastLiveCount && !step.count && !isStack && stage.querySelector('.mem-cell')) fadeMemory(stage);
  lastLiveCount = step.count;
  const signature = key + ':' + n + ':' + (step.count === 0 ? 'empty' : 'live');
  if (patterns[key].frameName || key === 'logarithmic') {
    if (stageSignature !== key + ':' + n) {
      stage.replaceChildren();
      const stack = document.createElement('div');
      stack.className = 'stack';
      stage.append(stack);
      stageSignature = key + ':' + n;
    }
    const stack = stage.firstElementChild;
    while (stack.children.length > step.frames.length) removeFrame(stack.lastElementChild);
    step.frames.forEach((value, i) => {
      let frame = stack.children[i];
      if (!frame) {
        frame = document.createElement('div');
        frame.className = 'frame';
        frame.textContent = (patterns[key].frameName || 'halve') + '(' + value + ')';
        stack.append(frame);
      }
      frame.classList.toggle('top', i === step.frames.length - 1);
    });
    let empty = stage.querySelector('.empty');
    if (!step.frames.length && !empty) {
      empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'No active frames';
      stage.append(empty);
    } else if (step.frames.length && empty) empty.remove();
  } else if (key === 'constant') {
    if (!step.count) stage.replaceChildren(emptyMessage());
    else {
      let row = stage.querySelector('.cell-row');
      if (!row) {
        row = document.createElement('div');
        row.className = 'cell-row';
        stage.replaceChildren(row);
      }
      const values = ['sum = ' + (step.sum ?? 0)];
      if (step.count > 1) values.push('i = ' + Math.max(0, step.cursor));
      while (row.children.length > values.length) row.lastElementChild.remove();
      values.forEach((value, index) => {
        if (!row.children[index]) row.append(cell(value));
        else row.children[index].textContent = value;
      });
    }
    stageSignature = '';
  } else {
    if (stageSignature !== signature) {
      stage.replaceChildren();
      if (!step.count) stage.append(emptyMessage());
      else if (key === 'linear') {
        stage.append(rowOfCells(Array(n).fill(0), 'blank'));
      } else {
        const matrix = document.createElement('div');
        matrix.className = 'matrix' + (n > 12 ? ' compact' : '');
        matrix.style.gridTemplateColumns = 'repeat(' + n + ', ' + (n > 12 ? '17px' : '32px') + ')';
        for (let i = 0; i < n * n; i++) {
          const el = cell('0', 'blank');
          el.title = 'Row ' + Math.floor(i / n) + ', column ' + i % n;
          matrix.append(el);
        }
        stage.append(matrix);
      }
      stageSignature = signature;
    }
    if (step.count) {
      const cells = stage.querySelectorAll('.mem-cell');
      cells.forEach((el, i) => {
        const filled = i < step.filled;
        const active = key === 'linear' ? i === step.cursor : Math.floor(i / n) === step.cursor;
        const value = filled ? (key === 'linear' ? i + 1 : Math.floor(i / n) + i % n) : 0;
        if (el.textContent !== String(value)) el.textContent = value;
        el.className = 'mem-cell' + (filled ? '' : ' blank') + (active ? ' active' : '');
      });
    }
  }
  const active = stage.querySelector('.active');
  if (active) {
    const cellBox = active.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    if (cellBox.bottom > stageBox.bottom) stage.scrollTop += cellBox.bottom - stageBox.bottom + 5;
    else if (cellBox.top < stageBox.top) stage.scrollTop -= stageBox.top - cellBox.top + 5;
  }
  stage.setAttribute('aria-label', patterns[key].label + ': ' + step.count + ' live ' + patterns[key].unit);
}

function emptyMessage() {
  const el = document.createElement('div');
  el.className = 'empty';
  el.textContent = 'No working storage shown';
  return el;
}

function render() {
  const step = steps[position];
  const pattern = patterns[key];
  $('code').querySelectorAll('.code-line').forEach((line, i) => line.classList.toggle('current', i === step.line));
  renderMemory(step);
  $('liveCount').textContent = step.count.toLocaleString();
  $('peakCount').textContent = Math.max(...steps.map(s => s.count)).toLocaleString();
  $('stepNumber').textContent = 'Step ' + (position + 1) + ' of ' + steps.length;
  $('stepText').textContent = step.text;
  $('progress').max = steps.length - 1;
  $('progress').value = position;
  $('back').disabled = position === 0;
  $('forward').disabled = position === steps.length - 1;
  $('play').disabled = timer !== null || position === steps.length - 1;
  $('pause').disabled = timer === null;
  $('playStatus').textContent = position === steps.length - 1 ? 'Complete' : timer !== null ? 'Playing' : position ? 'Paused' : 'Ready';
  $('memoryLabel').textContent = (patterns[key].frameName || key === 'logarithmic') ? 'Call stack · newest frame on top' : 'Auxiliary storage · ' + pattern.unit;
}

function stop() {
  clearInterval(timer);
  timer = null;
}
function restart() {
  stop();
  position = 0;
  steps = buildSteps(key, n);
  stageSignature = '';
  const pattern = patterns[key];
  $('patternTitle').textContent = pattern.name;
  $('description').textContent = pattern.description;
  $('classification').textContent = pattern.label;
  $('why').textContent = pattern.why;
  highlightedCode($('code'), pattern, true);
  renderInput();
  render();
}
function move(delta) {
  position = Math.max(0, Math.min(steps.length - 1, position + delta));
  if (position === steps.length - 1) stop();
  render();
}
function setSize(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > (patterns[key].max || 50)) return false;
  n = parsed;
  $('size').value = n;
  $('range').value = n;
  restart();
  return true;
}
function start() {
  if (timer !== null || position === steps.length - 1) return;
  timer = setInterval(() => move(1), Number($('speed').value));
  render();
}

for (const [id, pattern] of Object.entries(patterns)) {
  const option = document.createElement('option');
  option.value = id;
  option.textContent = pattern.label + ' · ' + pattern.name;
  $('pattern').append(option);
}
$('pattern').addEventListener('change', () => { key = $('pattern').value;
  const max = patterns[key].max || 50;
  $('size').max = max; $('range').max = max;
  setSize(Math.min(n, max)); });
$('range').addEventListener('input', () => setSize($('range').value));
$('size').addEventListener('input', () => setSize($('size').value));
$('size').addEventListener('change', () => { if (!setSize($('size').value)) $('size').value = n; });
$('back').addEventListener('click', () => { stop(); move(-1); });
$('forward').addEventListener('click', () => { stop(); move(1); });
$('reset').addEventListener('click', restart);
$('play').addEventListener('click', start);
$('pause').addEventListener('click', () => { stop(); render(); });
$('speed').addEventListener('change', () => { if (timer !== null) { stop(); start(); } });

highlightedCode($('compareCodeA'), patterns.constant);
highlightedCode($('compareCodeB'), patterns.linear);
function compare() {
  const size = Number($('compareRange').value);
  $('compareN').textContent = size;
  $('compareMemoryA').replaceChildren(rowOfCells(['sum', 'i'], ''));
  $('compareMemoryB').replaceChildren(rowOfCells(Array.from({length:size}, (_, i) => i + 1), ''));
  $('compareStatA').textContent = '2 modeled working slots · O(1) auxiliary space';
  $('compareStatB').textContent = size + ' copied cells · O(n) auxiliary space (fixed locals omitted)';
}
$('compareRange').addEventListener('input', compare);

const questions = [
  {q:'What does auxiliary space measure?', a:['All input values','Extra working memory used by the algorithm','The number of instructions'], correct:1, why:'Auxiliary space excludes the supplied input and counts additional working storage.'},
  {q:'A method uses a sum and an index to visit an array. What is its auxiliary space?', a:['O(n)','O(log n)','O(1)'], correct:2, why:'The same fixed local slots are reused for every element.'},
  {q:'What space does this allocation require as n grows?', code:'int[] copy = new int[n];', a:['O(n²)','O(n)','O(1)'], correct:1, why:'The new array contains n integer cells.'},
  {q:'A Java method creates new int[n][n]. What is its auxiliary growth?', a:['O(n²)','O(n)','O(log n)'], correct:0, why:'There are n rows of n integer cells, giving n × n cells.'},
  {q:'A recursive method halves n at each call. How does maximum stack depth grow?', a:['O(n)','O(1)','O(log n)'], correct:2, why:'Each halving adds one active frame until the base case.'},
  {q:'What are the costs of a loop that sums n array values with a running total?', a:['O(n) time and O(1) auxiliary space','O(n) time and O(n) auxiliary space','O(1) time and O(n) auxiliary space'], correct:0, why:'The loop visits n values while reusing fixed working slots.'},
  {q:'A sensor device must process a large stream with limited RAM. Which approach uses less auxiliary space?', a:['Keep every reading in a new array','Keep a running sum and count','Store a square table of readings'], correct:1, why:'A running sum and count use a fixed number of slots.'},
  {q:'An input array has n values and a method makes a second n-value copy. What is total space growth?', a:['O(1)','O(n²)','O(n)'], correct:2, why:'Input O(n) plus auxiliary O(n) is O(n) total space.'}
];
let questionIndex = 0, score = 0, answered = false;
function renderQuiz() {
  answered = false;
  const done = questionIndex >= questions.length;
  $('quizProgress').textContent = done ? 'Assessment complete' : 'Question ' + (questionIndex + 1) + ' of ' + questions.length;
  $('quizScore').textContent = 'Score: ' + score + ' / ' + questions.length;
  $('quizBar').max = questions.length;
  $('quizBar').value = questionIndex;
  $('feedback').textContent = '';
  $('feedback').className = '';
  $('quizContent').replaceChildren();
  $('quizNext').disabled = true;
  $('quizNext').textContent = questionIndex === questions.length - 1 ? 'See results →' : 'Next question →';
  if (done) {
    const heading = document.createElement('h3');
    heading.textContent = 'Final score: ' + score + ' / ' + questions.length;
    $('quizContent').append(heading);
    $('quizNext').hidden = true;
    return;
  }
  $('quizNext').hidden = false;
  const q = questions[questionIndex];
  const heading = document.createElement('h3');
  heading.textContent = q.q;
  $('quizContent').append(heading);
  if (q.code) {
    const pre = document.createElement('pre');
    pre.className = 'code';
    pre.style.padding = '12px';
    pre.textContent = q.code;
    $('quizContent').append(pre);
  }
  const choices = document.createElement('div');
  choices.className = 'answers';
  q.a.forEach((answer, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = answer;
    button.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      if (index === q.correct) score++;
      [...choices.children].forEach((el, i) => {
        el.disabled = true;
        if (i === q.correct) el.classList.add('correct');
        else if (i === index) el.classList.add('wrong');
      });
      $('feedback').textContent = (index === q.correct ? 'Correct. ' : 'Incorrect. ' ) + q.why;
      $('feedback').className = index === q.correct ? '' : 'incorrect';
      $('quizScore').textContent = 'Score: ' + score + ' / ' + questions.length;
      $('quizBar').value = questionIndex + 1;
      $('quizNext').disabled = false;
    });
    choices.append(button);
  });
  $('quizContent').append(choices);
}
$('quizNext').addEventListener('click', () => { if (answered) { questionIndex++; renderQuiz(); } });
$('quizReset').addEventListener('click', () => { questionIndex = 0; score = 0; renderQuiz(); });

restart();
compare();
renderQuiz();
