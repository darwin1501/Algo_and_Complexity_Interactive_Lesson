(() => {
  const $ = id => document.getElementById(id);
  const engine = window.AlgorithmVisualSteps;
  const defaults = {exponential:5, factorial:4, cubic:4, square:5};
  const notes = {
    constant:'One indexed read stays constant as the array grows. Array preparation is excluded.',
    log:'Each comparison discards about half the remaining range. The graph models worst-case checks.',
    linear:'Each check moves to the next element. An absent target requires n checks in the worst case.',
    bubble:'Each pass shortens the unsorted range. The nested loops perform n(n − 1)/2 comparisons.',
    linearithmic:'Splitting creates about log n levels. Merging processes the elements at each level.',
    square:'The two loops visit every ordered pair of indices, giving n² visits.',
    cubic:'Three nested loops visit every ordered triple of indices, giving n³ visits.',
    exponential:'Each non-base Fibonacci call branches twice. The 2ⁿ graph is an upper bound; the tree shows actual calls.',
    factorial:'Choosing each remaining element produces n! permutations. Swapping back restores the array between choices.'
  };
  let key, example, size=8, seed=0, data=[], iterator, pending, state, step=0, currentTarget=7;
  let timer=null, playing=false, nodes=new Map(), order=[];
  const transfers=new Set();
  const target = () => currentTarget;
  const index = () => Math.max(0, Math.min(size-1, Number($('visualIndex').value) || 0));
  const delay = () => Number($('visualSpeed').value);
  const isSearch = () => key === 'log' || key === 'linear';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function stop() {
    playing=false; clearTimeout(timer); timer=null;
    for (const node of nodes.values()) for (const animation of node.getAnimations()) animation.cancel();
    for (const ghost of transfers) { for (const animation of ghost.getAnimations()) animation.cancel(); ghost.remove(); }
    transfers.clear();
  }
  function buttons() {
    $('visualPlay').disabled = playing || pending.done;
    $('visualPause').disabled = !playing;
    $('visualNext').disabled = playing || pending.done;
    $('visualStatus').textContent = pending.done ? 'Complete' : playing ? 'Playing' : step ? 'Paused' : 'Ready';
  }
  function reset() {
    stop(); step=0;
    if ($('visualTarget').value && $('visualTarget').validity.valid) currentTarget=Number($('visualTarget').value);
    size = Math.max(1, Math.min(engine.limits[key], Math.round(Number($('visualSize').value) || 1)));
    $('visualSize').value=size; $('visualSize').max=engine.limits[key];
    $('visualIndex').max=size-1;
    $('visualIndex').value=index();
    $('visualIndexControl').hidden=key !== 'constant';
    $('visualTargetControl').hidden=!isSearch();
    if (isSearch()) $('visualTarget').value=$('searchTarget').value;
    $('visualGenerate').disabled=key === 'exponential';
    $('visualGenerate').title=key === 'exponential' ? 'Fibonacci calls depend on the input n.' : 'Generate another array.';
    data=engine.generateData(size,seed);
    iterator=engine.steps(key,data,target(),index());
    pending=iterator.next();
    state=engine.initial(key,data,target(),index());
    if (key === 'exponential') state.operation='Ready to call fibonacci(' + size + ').';
    if (key === 'factorial') state.operation='Ready to generate permutations.';
    nodes.clear(); order=[]; $('visualCells').replaceChildren();
    render(); buttons();
  }
  function selectPattern(nextKey) {
    key=nextKey;
    example=window.GROWTH_EXAMPLES.find(e=>e.key===key);
    if (!example || !engine.limits[key]) return;
    $('visualAlgorithm').textContent=example.algorithm + ' · ' + example.label;
    $('visualDescription').textContent=example.explanation;
    $('visualComplexity').textContent='Why ' + example.label + '? ' + notes[key];
    $('visualSize').value=defaults[key] || 8;
    $('visualCaption').textContent=key === 'exponential' ? 'Recursive call tree' :
      key === 'square' || key === 'cubic' ? 'Index traversal' : 'Array elements';
    reset();
  }
  function renderCells(s) {
    const container=$('visualCells');
    container.hidden=key === 'exponential';
    if (container.hidden) return;
    // Bubble sort keeps the same element node as it moves between positions.
    const keys=s.values.map((v,i)=>key === 'bubble' ? 'value-' + v : 'index-' + i);
    const oldRects=new Map();
    if (key === 'bubble' && order.length) {
      for (const [id,node] of nodes) {
        for (const animation of node.getAnimations()) animation.cancel();
        oldRects.set(id,node.getBoundingClientRect());
      }
    }
    const ordered=[];
    keys.forEach((id,i) => {
      let node=nodes.get(id);
      if (!node) { node=document.createElement('span'); nodes.set(id,node); }
      node.textContent=s.values[i];
      const classes=['visual-cell'];
      if (s.eliminated.includes(i)) classes.push('out');
      if (s.sorted.includes(i)) classes.push('sorted');
      if (s.active.includes(i)) classes.push('active');
      if (s.compare.includes(i)) classes.push('compare');
      if (s.moving.includes(i)) classes.push('moving');
      if (s.found === i) classes.push('found');
      if (s.groups.some(([lo])=>lo===i)) classes.push('group-start');
      node.className=classes.join(' ');
      node.title='Index ' + i + ', value ' + s.values[i];
      ordered.push(node);
    });
    if (keys.join('|') !== order.join('|')) {
      container.replaceChildren(...ordered);
      order=keys;
      if (!reducedMotion.matches && key === 'bubble') keys.forEach(id => {
        const before=oldRects.get(id), node=nodes.get(id), after=node.getBoundingClientRect();
        if (!before) return;
        const dx=before.left-after.left, dy=before.top-after.top;
        if (dx || dy) node.animate([{transform:'translate(' + dx + 'px,' + dy + 'px)'}, {transform:'translate(0,0)'}],
          {duration:Math.min(400,delay()*.8), easing:'ease-in-out'});
      });
    }
  }
  function extra(s) {
    const el=$('visualExtra');
    el.replaceChildren(); el.hidden=true;
    function line(label, values, active=-1) {
      const row=document.createElement('div'); row.className='extra-row';
      const title=document.createElement('span'); title.className='extra-label'; title.textContent=label; row.append(title);
      values.forEach((v,i) => {
        const cell=document.createElement('span'); cell.className='extra-cell' + (i===active?' active':'');
        if (label === 'Merge buffer') cell.dataset.bufferIndex=i;
        cell.textContent=v; row.append(cell);
      });
      el.append(row);
    }
    if (key === 'exponential') {
      el.hidden=false;
      const depths=[...new Set(s.tree.map(n=>n.depth))];
      if (!depths.length) line('Input', ['F(' + size + ')']);
      for (const depth of depths) {
        const level=s.tree.filter(n=>n.depth===depth);
        const row=document.createElement('div'); row.className='tree-level';
        const title=document.createElement('span'); title.className='extra-label'; title.textContent='Level ' + depth; row.append(title);
        for (const n of level) {
          const cell=document.createElement('span');
          cell.className='extra-cell' + (n.id===s.activeNode?' active':'') + (n.value!==null?' done':'');
          cell.textContent='F(' + n.n + ')' + (n.value===null?'':' = ' + n.value);
          cell.title='Call ' + n.id + (n.parent<0?' (root)':' · parent ' + n.parent);
          row.append(cell);
        }
        el.append(row);
      }
    } else if (key === 'linearithmic' && s.buffer.length) {
      el.hidden=false; line('Merge buffer',s.buffer);
    } else if (key === 'factorial') {
      el.hidden=false; line('Permutations generated', [s.permutations || 0]);
      for (const row of s.recent) line('Result',row);
    } else if (s.coordinates) {
      el.hidden=false; line('Loop indices',s.coordinates);
    }
  }
  function animateTransfer(s) {
    if (!s.transfer || reducedMotion.matches) return;
    const t=s.transfer;
    const locate=(kind,i)=>kind === 'array' ? nodes.get('index-' + i)
      : $('visualExtra').querySelector('[data-buffer-index="' + i + '"]');
    const from=locate(t.from,t.fromIndex), to=locate(t.to,t.toIndex);
    if (!from || !to) return;
    const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
    const ghost=document.createElement('span');
    ghost.className='visual-cell visual-ghost'; ghost.textContent=from.textContent;
    ghost.setAttribute('aria-hidden','true');
    Object.assign(ghost.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});
    document.body.append(ghost); transfers.add(ghost);
    const animation=ghost.animate([
      {transform:'translate(0,0)'},
      {transform:'translate(' + (b.left-a.left) + 'px,' + (b.top-a.top) + 'px)'}
    ],{duration:Math.min(400,delay()*.8),easing:'ease-in-out'});
    const remove=()=>{ transfers.delete(ghost); ghost.remove(); };
    animation.finished.then(remove,remove);
  }
  function render() {
    renderCells(state); extra(state); animateTransfer(state);
    $('visualStep').textContent=step;
    $('visualComparisons').textContent=state.comparisons;
    $('visualSwaps').textContent=['bubble','factorial'].includes(key) ? state.swaps : '—';
    $('visualProcessed').textContent=state.processed;
    $('visualOperation').textContent=state.operation;
    if (isSearch()) {
      const range=state.range;
      $('visualRange').textContent='Target: ' + target() + (range ? ' · Range: ' + (range.length ? range.join('–') : 'empty') : '');
    } else if (key === 'constant') $('visualRange').textContent='Index: ' + index();
    else $('visualRange').textContent=key === 'exponential' ? 'Input: F(' + size + ')' : 'Visual size: ' + size;
  }
  function advance() {
    if (pending.done) { stop(); buttons(); return; }
    state=pending.value; step++; pending=iterator.next();
    render();
    if (pending.done) stop();
    buttons();
  }
  function tick() {
    if (!playing) return;
    advance();
    if (playing) timer=setTimeout(tick,delay());
  }
  $('visualPlay').addEventListener('click', () => {
    if (playing || pending.done) return;
    playing=true; buttons(); timer=setTimeout(tick,delay());
  });
  $('visualPause').addEventListener('click', () => { stop(); buttons(); });
  $('visualNext').addEventListener('click', () => { stop(); advance(); });
  $('visualReset').addEventListener('click', reset);
  $('visualSpeed').addEventListener('input', () => {
    $('visualSpeedLabel').textContent=delay() + ' ms';
    if (playing) { clearTimeout(timer); timer=setTimeout(tick,delay()); }
  });
  $('visualSize').addEventListener('change', reset);
  $('visualIndex').addEventListener('change', reset);
  $('visualGenerate').addEventListener('click', () => {
    const before=engine.prepare(key,data).join(',');
    do { seed++; } while (engine.prepare(key,engine.generateData(size,seed)).join(',')===before);
    reset();
  });
  $('visualTarget').addEventListener('change', () => {
    if (!$('visualTarget').value || !$('visualTarget').validity.valid) $('visualTarget').value=currentTarget;
    reset();
  });
  $('searchTarget').addEventListener('input', () => {
    if (isSearch() && $('searchTarget').value && $('searchTarget').validity.valid) {
      $('visualTarget').value=$('searchTarget').value; reset();
    }
  });
  document.addEventListener('lab:patternchange', e => selectPattern(e.detail.key));
  selectPattern($('pattern').value);
})();
