// Independent, lazy operation streams for the classroom visualization.
(function (root) {
  const limits = {constant:16, log:16, linear:16, linearithmic:12, bubble:12,
    square:8, cubic:5, exponential:8, factorial:5};
  const initialData = [8,3,6,2,9,4,7,1,10,11,12,13,14,15,16,17,18];
  function generateData(size, seed = 0) {
    if (!seed) return initialData.slice(0, size);
    const a = Array.from({length:Math.max(size*3, 10)}, (_, i) => i + 1);
    let x = seed >>> 0;
    for (let i = a.length - 1; i > 0; i--) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      const j = x % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, size);
  }
  function prepare(key, values) {
    const a = values.slice();
    return key === 'log' ? a.sort((x,y) => x-y) : a;
  }
  function initial(key, values, target = 7, index = values.length - 1) {
    return {values:prepare(key, values), comparisons:0, swaps:0, processed:0,
      active:[], compare:[], moving:[], found:-1, eliminated:[], sorted:[],
      groups:[], buffer:[], tree:[], recent:[], range:null, index,
      operation:'Ready to begin.'};
  }

  function* steps(key, values, target = 7, index = values.length - 1) {
    const a = prepare(key, values), visited = new Set();
    let comparisons = 0, swaps = 0, processedCalls = 0;
    const touch = (...indices) => indices.forEach(i => visited.add(i));
    const snapshot = (operation, details = {}) => ({
      values:a.slice(), comparisons, swaps,
      processed:key === 'exponential' ? processedCalls : visited.size,
      active:[], compare:[], moving:[], found:-1, eliminated:[], sorted:[],
      groups:[], buffer:[], tree:[], recent:[], range:null, index,
      operation, ...details
    });
    const swap = (i,j) => {
      if (i === j) return;
      [a[i], a[j]] = [a[j], a[i]]; swaps++;
    };
    const indices = (lo,hi) => Array.from({length:Math.max(0,hi-lo+1)}, (_,i) => lo+i);
    if (key === 'constant') {
      if (index < 0 || index >= a.length) return;
      touch(index);
      yield snapshot('Read index ' + index + ' directly. Its value is ' + a[index] + '.', {active:[index], found:index});
    } else if (key === 'linear') {
      for (let i=0; i<a.length; i++) {
        touch(i); comparisons++;
        const found = a[i] === target;
        const message = found ? '. Target found.' : i === a.length-1
          ? '. The target is absent.' : '. Continue to the next value.';
        yield snapshot('Compare ' + a[i] + ' with target ' + target + message,
          {active:[i], compare:[i], found:found ? i : -1, range:[i,a.length-1],
            eliminated:indices(0,i-1)});
        if (found) return;
      }
    } else if (key === 'log') {
      let lo=0, hi=a.length-1;
      while (lo <= hi) {
        const mid=Math.floor((lo+hi)/2), value=a[mid];
        touch(mid); comparisons++;
        const outside = [...indices(0,lo-1), ...indices(hi+1,a.length-1)];
        yield snapshot('Compare middle value ' + value + ' with target ' + target + '.',
          {active:[mid], compare:[mid], found:value === target ? mid : -1, eliminated:outside, range:[lo,hi]});
        if (value === target) return;
        const side = value < target ? 'left' : 'right';
        if (value < target) lo=mid+1; else hi=mid-1;
        yield snapshot('Eliminate the ' + side + ' half and the middle value. ' +
          (lo > hi ? 'The target is absent.' : 'Continue in the remaining range.'),
          {eliminated:[...indices(0,lo-1), ...indices(hi+1,a.length-1)], range:lo<=hi?[lo,hi]:[]});
      }
    } else if (key === 'bubble') {
      let sortedFrom=a.length;
      for (let end=a.length-1; end>0; end--) {
        for (let i=0; i<end; i++) {
          touch(i,i+1); comparisons++;
          const x=a[i], y=a[i+1];
          yield snapshot('Compare adjacent values ' + x + ' and ' + y + '.', {compare:[i,i+1], sorted:indices(sortedFrom,a.length-1)});
          if (x > y) {
            swap(i,i+1);
            yield snapshot('Swap ' + x + ' and ' + y + ' because they are out of order.',
              {moving:[i,i+1], sorted:indices(sortedFrom,a.length-1)});
          }
        }
        sortedFrom=end;
        yield snapshot(end === 1 ? 'The array is sorted.' : 'The largest remaining value is now in its final position.',
          {sorted:indices(end === 1 ? 0 : sortedFrom,a.length-1)});
      }
    } else if (key === 'linearithmic') {
      function* mergeSort(lo,hi) {
        if (lo >= hi) return;
        const mid=Math.floor((lo+hi)/2);
        yield snapshot('Divide this section into two smaller sections.',
          {active:indices(lo,hi), groups:[[lo,mid],[mid+1,hi]]});
        yield* mergeSort(lo,mid); yield* mergeSort(mid+1,hi);
        const left=a.slice(lo,mid+1), right=a.slice(mid+1,hi+1), buffer=[];
        let i=0,j=0;
        while (i<left.length || j<right.length) {
          let takeLeft;
          if (i<left.length && j<right.length) {
            comparisons++; touch(lo+i,mid+1+j);
            yield snapshot('Compare ' + left[i] + ' and ' + right[j] + ' from the two sorted sections.',
              {compare:[lo+i,mid+1+j], groups:[[lo,mid],[mid+1,hi]], buffer:buffer.slice()});
            takeLeft=left[i] <= right[j];
          } else takeLeft=i<left.length;
          const sourceIndex=takeLeft ? lo+i : mid+1+j;
          const value=takeLeft ? left[i++] : right[j++];
          buffer.push(value);
          yield snapshot('Copy ' + value + ' into the merged section.',
            {active:[sourceIndex], groups:[[lo,mid],[mid+1,hi]], buffer:buffer.slice(),
              transfer:{from:'array', fromIndex:sourceIndex, to:'buffer', toIndex:buffer.length-1}});
        }
        for (let k=0; k<buffer.length; k++) {
          a[lo+k]=buffer[k]; touch(lo+k);
          yield snapshot('Write ' + buffer[k] + ' back into the main array.',
            {active:[lo+k], groups:[[lo,hi]], buffer:buffer.slice(),
              transfer:{from:'buffer', fromIndex:k, to:'array', toIndex:lo+k}});
        }
      }
      yield* mergeSort(0,a.length-1);
      if (a.length > 1) yield snapshot('The full array is sorted.', {sorted:indices(0,a.length-1)});
    } else if (key === 'square' || key === 'cubic') {
      for (let i=0; i<a.length; i++) for (let j=0; j<a.length; j++) {
        if (key === 'square') {
          touch(i,j);
          yield snapshot('Visit pair (' + i + ', ' + j + ').', {active:[i,j], coordinates:[i,j]});
        } else for (let k=0; k<a.length; k++) {
          touch(i,j,k);
          yield snapshot('Visit triple (' + i + ', ' + j + ', ' + k + ').', {active:[i,j,k], coordinates:[i,j,k]});
        }
      }
    } else if (key === 'exponential') {
      const tree=[];
      function* fib(n, parent=-1, depth=0) {
        const id=tree.length;
        tree.push({id, n, parent, depth, value:null}); processedCalls++;
        yield snapshot('Enter fibonacci(' + n + ').', {tree:tree.map(t=>({...t})), activeNode:id});
        let value=n;
        if (n>1) {
          const left=yield* fib(n-1,id,depth+1);
          const right=yield* fib(n-2,id,depth+1);
          value=left+right;
        }
        tree[id].value=value;
        yield snapshot('Return ' + value + ' from fibonacci(' + n + ').',
          {tree:tree.map(t=>({...t})), activeNode:id});
        return value;
      }
      yield* fib(a.length);
    } else if (key === 'factorial') {
      let count=0;
      const recent=[];
      function* permute(position) {
        if (position === a.length) {
          count++; recent.push(a.slice()); if (recent.length>5) recent.shift();
          yield snapshot('Generated permutation ' + count + '.', {active:indices(0,a.length-1), recent:recent.map(r=>r.slice()), permutations:count});
          return;
        }
        for (let i=position; i<a.length; i++) {
          touch(position,i);
          if (i !== position) {
            const x=a[position], y=a[i]; swap(position,i);
            yield snapshot('Choose ' + y + ' for position ' + position + ' by swapping with ' + x + '.',
              {moving:[position,i], recent:recent.map(r=>r.slice()), permutations:count});
          } else {
            yield snapshot('Choose ' + a[position] + ' for position ' + position + '.',
              {active:[position], recent:recent.map(r=>r.slice()), permutations:count});
          }
          yield* permute(position+1);
          if (i !== position) {
            swap(position,i);
            yield snapshot('Swap back to restore the previous arrangement.',
              {moving:[position,i], recent:recent.map(r=>r.slice()), permutations:count});
          }
        }
      }
      yield* permute(0);
    }
  }
  root.AlgorithmVisualSteps = {limits, generateData, prepare, initial, steps};
})(globalThis);
