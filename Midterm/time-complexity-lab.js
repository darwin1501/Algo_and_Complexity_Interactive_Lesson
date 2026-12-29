(() => {
  const $ = id => document.getElementById(id);
  const examples = window.GROWTH_EXAMPLES;
  const fmt = value => {
    if (value >= 1e9) return value.toExponential(2).replace('e+', 'e');
    return Number(value).toLocaleString('en-US', {maximumFractionDigits:2});
  };
  const colors = ['#f4bb65','#a89bff','#36d6ba','#81b8ff','#ff8585','#f18bd4','#e1a76f','#8cdb98','#81b8ff'];
  const colorByKey = {constant:colors[0], log:colors[1], linear:colors[2], linearithmic:colors[3],
    square:colors[4], cubic:colors[5], exponential:colors[6], factorial:colors[7], bubble:colors[8]};
  examples.forEach(example => { example.color = colorByKey[example.key]; });
  let selected = examples.find(e => e.key === 'linear');
  let original = '', running = false, selectionVersion = 0, searchTarget = 7;
  const isSearch = () => selected.key === 'log' || selected.key === 'linear';
  const targetDeclaration = /(\bint target\s*=\s*)(-?\d+)(\s*;)/;
  let plot = {left:90,right:500,top:18,bottom:200}, yMax = 8;
  const references = ['constant','log','linear','square'];
  const visible = () => examples.filter(e => references.includes(e.key) || e === selected);
  const X = n => plot.left + ((n - 1) / Math.max(1, selected.max - 1)) * (plot.right - plot.left);
  const Y = value => plot.bottom - Math.log10(Math.max(1, value)) / yMax * (plot.bottom - plot.top);
  function curvePath(example) {
    const steps = Math.min(selected.max - 1, 240);
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const n = Math.max(1, Math.round(1 + (selected.max - 1) * i / Math.max(1, steps)));
      points.push((i ? 'L' : 'M') + X(n).toFixed(2) + ' ' + Y(example.model(n)).toFixed(2));
    }
    return points.join(' ');
  }
  function buildChart() {
    const wrap = $('chart').parentElement;
    const width = Math.max(260, wrap.clientWidth), height = Math.max(150, wrap.clientHeight);
    $('chart').setAttribute('viewBox', `0 0 ${width} ${height}`);
    plot = {left:Math.min(100, Math.max(57, width * .12)), right:width-16, top:13, bottom:height-40};
    yMax = Math.max(1, Math.ceil(Math.log10(Math.max(...visible().map(e => e.model(selected.max))))));
    let svg = '';
    const step = Math.max(1, Math.ceil(yMax / 5));
    for (let p = 0; p <= yMax; p += step) {
      const y = Y(10 ** p);
      const label = p < 5 ? fmt(10 ** p) : '10^' + p;
      svg += `<line class="gridline" x1="${plot.left}" x2="${plot.right}" y1="${y}" y2="${y}"/><text class="tick-label" x="${plot.left-8}" y="${y+4}" text-anchor="end">${label}</text>`;
    }
    const ticks = [...new Set(Array.from({length:5}, (_,i) => Math.round(1+(selected.max-1)*i/4)))];
    for (const n of ticks) {
      const x = X(n);
      svg += `<line class="gridline" opacity=".55" x1="${x}" x2="${x}" y1="${plot.top}" y2="${plot.bottom}"/><text class="tick-label" x="${x}" y="${plot.bottom+17}" text-anchor="middle">${fmt(n)}</text>`;
    }
    svg += `<path class="axis" d="M${plot.left} ${plot.top} V${plot.bottom} H${plot.right}"/>`;
    for (const e of visible()) svg += `<path class="curve ${e === selected ? 'selected' : ''}" d="${curvePath(e)}" stroke="${e.color}" style="color:${e.color}"/>`;
    svg += `<line id="cursor" class="cursor-line" y1="${plot.top}" y2="${plot.bottom}"/><circle id="cursorDot" class="cursor-dot" r="6" fill="${selected.color}"/>`;
    const mid = (plot.top+plot.bottom)/2;
    svg += `<text class="axis-label" x="14" y="${mid}" text-anchor="middle" transform="rotate(-90 14 ${mid})">Work (log scale)</text><text class="axis-label" x="${(plot.left+plot.right)/2}" y="${height-3}" text-anchor="middle">Input size, n</text>`;
    $('chart').innerHTML = svg;
    $('chart').setAttribute('aria-label', `Theoretical growth graph highlighting ${selected.label}, ${selected.name}`);
    $('legend').innerHTML = visible().map(e => `<span><i class="dot" style="background:${e.color}"></i>${e.label} · ${e.name}</span>`).join('');
  }
  function inputN() {
    return Math.max(1, Math.min(selected.max, Math.round(Number($('n').value) || 1)));
  }
  function updateGraph() {
    const n = inputN(), a = selected.model(n), b = selected.model(n*2);
    $('n').value = n; $('range').value = n;
    $('current').textContent = 'n = ' + fmt(n);
    $('next').textContent = 'n = ' + fmt(n*2);
    const unit = selected.key === 'exponential' || selected.key === 'linearithmic' ? ' model units' : ' operations';
    $('work').textContent = fmt(a) + unit;
    $('work2').textContent = fmt(b) + unit;
    $('factor').textContent = a ? fmt(b/a) + '×' : '—';
    $('complexity').textContent = selected.label;
    $('patternName').textContent = selected.name + ' growth';
    const doubling = {
      constant:'Doubling n leaves this model unchanged.',
      log:'Doubling n adds one comparison to this model.',
      linear:'Doubling n doubles the worst-case checks.',
      linearithmic:'Doubling n adds a merge level and roughly doubles the work.',
      bubble:'Doubling n gives approximately four times as many adjacent comparisons.',
      square:'Doubling n multiplies the pair count by four.',
      cubic:'Doubling n multiplies the triple count by eight.',
      exponential:'Doubling n squares the 2ⁿ upper-bound model.',
      factorial:'Doubling n multiplies the number of permutations by (n + 1) through 2n.'
    };
    $('explain').textContent = doubling[selected.key];
    $('double').disabled = n >= selected.max;
    $('double').textContent = n >= selected.max ? 'Maximum reached' : 'Double input (×2)';
    const x = X(n), y = Y(a);
    $('cursor').setAttribute('x1', x); $('cursor').setAttribute('x2', x);
    $('cursorDot').setAttribute('cx', x); $('cursorDot').setAttribute('cy', y);
    $('graphReadout').textContent = `n = ${fmt(n)} · ${selected.label} model = ${fmt(a)}`;
  }

  const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tokens = /\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?[LlFfDd]?\b|\b(?:public|private|static|class|void|int|long|boolean|if|else|for|while|return|new|import|throw|break|continue|final|true|false|this)\b|\b(?:String|System|Arrays|Math|Integer|Long)\b/g;
  function highlightLine(line) {
    let html = '', last = 0;
    for (const match of line.matchAll(tokens)) {
      const word = match[0];
      html += escape(line.slice(last, match.index));
      const kind = word.startsWith('//') ? 'comment' : /^["']/.test(word) ? 'string' : /^\d/.test(word) ? 'number' : /^(String|System|Arrays|Math|Integer|Long)$/.test(word) ? 'type' : 'key';
      html += `<span class="token-${kind}">${escape(word)}</span>`;
      last = match.index + word.length;
    }
    return html + escape(line.slice(last));
  }
  function paint() {
    const code = $('code').value;
    if (isSearch()) {
      const match = code.match(targetDeclaration);
      $('searchTarget').disabled = !match;
      $('targetHint').textContent = match
        ? 'Enter the number to find. The array contains 0 through n − 1.'
        : 'Edit the target expression directly in the Java editor.';
      if (match) {
        searchTarget = Number(match[2]);
        $('searchTarget').value = searchTarget;
      }
    }
    const unchanged = code === original;
    $('codePaint').innerHTML = code.split('\n').map(line => {
      const focus = selected.focus.some(s => line.includes(s));
      return `<span class="code-line${focus ? ' growth' : ''}">${highlightLine(line) || ' '}</span>`;
    }).join('');
    $('editStatus').textContent = unchanged ? 'Example' : 'Edited';
    syncScroll();
  }
  function syncScroll() {
    $('codePaint').scrollTop = $('code').scrollTop;
    $('codePaint').scrollLeft = $('code').scrollLeft;
  }
  function sourceWithN(source, n) {
    return source.replace(/(\bint n\s*=\s*)\d+(\s*;)/, (_, before, after) => before+n+after);
  }
  function clearConsole() {
    $('runStatus').textContent = running ? 'Previous run finishing…' : 'Ready';
    $('runStatus').dataset.state = '';
    $('output').textContent = 'Run the Java example to see its output here.';
    $('cpuTime').textContent = '—'; $('memory').textContent = '—';
  }
  function loadPattern(example, n = example.initial) {
    selected = example; selectionVersion++;
    $('n').max = selected.max; $('range').max = selected.max;
    $('n').value = Math.min(selected.max, n);
    $('algorithmName').textContent = selected.algorithm;
    $('pattern').value = selected.key;
    $('algorithmExplanation').textContent = selected.explanation;
    $('codeExplanation').textContent = selected.structure;
    $('targetControl').hidden = !isSearch();
    original = sourceWithN(selected.source, inputN());
    if (isSearch()) original = original.replace(targetDeclaration, (_, a, _value, end) => a + searchTarget + end);
    $('code').value = original; $('code').scrollTop = 0; $('code').scrollLeft = 0;
    paint(); buildChart(); updateGraph(); clearConsole();
    document.dispatchEvent(new CustomEvent('lab:patternchange', {detail:{key:selected.key}}));
  }
  for (const example of examples) {
    const option = document.createElement('option');
    option.value = example.key;
    option.textContent = example.label + ' · ' + example.name;
    $('pattern').appendChild(option);
  }
  $('pattern').addEventListener('change', () => {
    const example = examples.find(e => e.key === $('pattern').value);
    if (example && example !== selected) loadPattern(example, inputN());
  });
  $('searchTarget').addEventListener('input', () => {
    const input = $('searchTarget');
    if (!input.value || !input.validity.valid || !Number.isInteger(input.valueAsNumber)) return;
    $('code').value = $('code').value.replace(targetDeclaration, (_, a, _value, end) => a + input.valueAsNumber + end);
    paint();
  });
  $('n').addEventListener('input', updateGraph);
  $('range').addEventListener('input', () => { $('n').value = $('range').value; updateGraph(); });
  $('double').addEventListener('click', () => { $('n').value = Math.min(selected.max, inputN()*2); updateGraph(); });
  $('reset').addEventListener('click', () => {
    searchTarget = 7;
    loadPattern(examples.find(e => e.key === 'linear'), 10);
  });
  $('resetCode').addEventListener('click', () => { selectionVersion++; $('code').value = original; paint(); clearConsole(); });
  $('useN').addEventListener('click', () => {
    const source = $('code').value;
    if (!/\bint n\s*=\s*\d+\s*;/.test(source)) {
      $('editStatus').textContent = 'No integer n declaration found'; return;
    }
    $('code').value = sourceWithN(source, inputN()); paint();
  });
  $('code').addEventListener('input', paint);
  $('code').addEventListener('scroll', syncScroll);
  $('code').addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      const el = $('code'); el.setRangeText('    ', el.selectionStart, el.selectionEnd, 'end'); paint();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode(); }
  });
  async function runCode() {
    if (running) return;
    if (isSearch() && !$('searchTarget').disabled && !$('searchTarget').reportValidity()) return;
    const source = $('code').value;
    if (!source.trim()) { $('runStatus').textContent = 'Enter Java code first'; $('runStatus').dataset.state = 'error'; return; }
    const version = selectionVersion;
    running = true; $('runCode').disabled = true; $('runCode').textContent = 'Running…';
    $('runStatus').textContent = 'Running on JDoodle…'; $('runStatus').dataset.state = '';
    $('output').textContent = 'Waiting for the compiler…'; $('cpuTime').textContent = '—'; $('memory').textContent = '—';
    try {
      const response = await fetch('/api/execute', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({code:source, stdin:$('stdin').value})
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'The execution request failed.');
      if (version !== selectionVersion) return;
      const labels = {'compile-error':'Compilation error', 'timeout':'Program timed out', 'runtime-error':'Runtime error', output:'Output received'};
      $('runStatus').textContent = labels[result.programStatus] || 'Output received';
      $('runStatus').dataset.state = result.programStatus && result.programStatus !== 'output' ? 'error' : '';
      $('output').textContent = result.output || '(No output)';
      $('cpuTime').textContent = result.cpuTime == null ? '—' : result.cpuTime + ' s';
      $('memory').textContent = result.memory == null ? '—' : String(result.memory);
    } catch (error) {
      if (version !== selectionVersion) return;
      $('runStatus').textContent = 'Execution unavailable'; $('runStatus').dataset.state = 'error';
      $('output').textContent = error.message || 'Could not reach the execution service.';
    } finally {
      running = false; $('runCode').disabled = false; $('runCode').textContent = 'Run Code';
      if (version !== selectionVersion) clearConsole();
    }
  }
  $('runCode').addEventListener('click', runCode);
  loadPattern(selected);
  new ResizeObserver(() => { buildChart(); updateGraph(); }).observe($('chart').parentElement);
})();
