// The visualization counts primary storage units, not JVM bytes.
export const patterns = {
  constant: {
    name: 'Constant space', label: 'O(1)', unit: 'working slots',
    description: 'Sum the input using a running total and an index. The same two local slots are reused.',
    code: [
      'static int sumArray(int[] a) {',
      '    int sum = 0; // One working slot',
      '    for (int i = 0; i < a.length; i++) { // Reuse i',
      '        sum += a[i];',
      '    }',
      '    return sum;',
      '}'
    ],
    allocations: [1, 2],
    why: 'The number of local variables stays fixed as the input grows. The input array is excluded from auxiliary space.'
  },
  linear: {
    name: 'Linear space', label: 'O(n)', unit: 'array cells',
    description: 'Copy the input into a new array while computing its sum.',
    code: [
      'static int sumWithBuffer(int[] a) {',
      '    int[] copy = new int[a.length]; // Allocate n cells',
      '    int sum = 0;',
      '    for (int i = 0; i < a.length; i++) {',
      '        copy[i] = a[i];',
      '        sum += copy[i];',
      '    }',
      '    return sum;',
      '}'
    ],
    allocations: [1],
    why: 'The new array has one cell per input element. All n cells exist together, so doubling n doubles the main storage.'
  },
  quadratic: {
    name: 'Quadratic space', label: 'O(n²)', unit: 'matrix cells',
    description: 'Allocate a square matrix and sum its values as each row is filled.',
    code: [
      'static int sumGrid(int n) {',
      '    int[][] matrix = new int[n][n]; // Allocate n × n cells',
      '    int sum = 0;',
      '    for (int row = 0; row < n; row++) {',
      '        for (int col = 0; col < n; col++) {',
      '            matrix[row][col] = row + col;',
      '            sum += matrix[row][col];',
      '        }',
      '    }',
      '    return sum;',
      '}'
    ],
    allocations: [1],
    why: 'There are n rows with n integer cells each. Java also stores row references and array headers, which do not change the O(n²) growth.'
  },
  factorial: {
    name: 'Recursive factorial', label: 'O(n)', unit: 'stack frames', max: 20, frameName: 'factorial',
    description: 'Factorial keeps one call active for each value down to 1. This Java long example is limited to n ≤ 20.',
    code: [
      'static long factorial(int n) {',
      '    if (n <= 1) return 1; // Base case',
      '    return n * factorial(n - 1); // Wait for child',
      '}'
    ],
    allocations: [0, 2],
    why: 'Each call reduces n by one, so n frames can be alive together. Returning unwinds the stack.'
  },
  logarithmic: {
    name: 'Logarithmic space', label: 'O(log n)', unit: 'stack frames',
    description: 'Each recursive call halves n and stays on the stack until its child returns.',
    code: [
      'static int halve(int n) {',
      '    if (n <= 1) return 0; // Base case',
      '    return 1 + halve(n / 2); // Keep this frame alive',
      '}'
    ],
    allocations: [0, 2],
    why: 'Each call halves the argument. For positive n, the maximum active depth is floor(log₂ n) + 1 frames.'
  }
};

// Bound the walkthrough length while retaining the final index and exact peak storage.
function checkpoints(n) {
  if (n <= 50) return Array.from({length:n}, (_, i) => i);
  return Array.from({length:50}, (_, i) => Math.ceil((i + 1) * n / 50) - 1);
}

export function buildSteps(key, n) {
  if (!Object.hasOwn(patterns, key)) throw new RangeError('Unknown pattern');
  if (!Number.isInteger(n) || n < 1 || n > (patterns[key].max || 100000)) throw new RangeError('n is outside the supported range');
  const steps = [];
  const add = (line, text, state = {}) => steps.push({
    line, text, count: 0, cursor: -1, filled: 0, frames: [], ...state
  });
  add(0, 'Ready. The method is about to start.');
  if (key === 'constant') {
    add(1, 'Initialize sum to 0. One working slot is in use.', {count: 1});
    add(2, 'Initialize i to 0. The two working slots will be reused.', {count: 2});
    for (const i of checkpoints(n)) {
      add(3, (n > 50 ? 'Process through index ' + i : 'Add a[' + i + '] = ' + (i + 1)) + '. The same sum and index slots are reused.',
        {count: 2, cursor: i, sum: ((i + 1) * (i + 2) / 2) | 0});
    }
    add(5, 'Return the sum. The method’s local slots are no longer needed.');
  } else if (key === 'linear') {
    add(1, 'Allocate all ' + n + ' array cells at once. Java initializes them to zero.', {count: n});
    for (const i of checkpoints(n)) {
      add(4, (n > 50 ? 'Copy through index ' + i : 'Copy a[' + i + '] into copy[' + i + ']') + '. No new array is allocated on this pass.',
        {count: n, cursor: i, filled: i + 1});
    }
    add(7, 'Return the sum. The temporary array can be reclaimed when no references remain.');
  } else if (key === 'quadratic') {
    add(1, 'Allocate ' + n + ' rows of ' + n + ' cells: ' + (n * n) + ' integer cells in total.', {count: n * n});
    for (const row of checkpoints(n)) {
      add(5, (n > 50 ? 'Fill through row ' : 'Fill row ') + row + '. All rows already exist in memory.',
        {count: n * n, cursor: row, filled: (row + 1) * n});
    }
    add(9, 'Return the sum. The temporary matrix can be reclaimed when no references remain.');
  } else if (key === 'factorial') {
    const frames = [];
    for (let value = n; value >= 1; value--) {
      frames.push(value);
      add(value === 1 ? 1 : 2, 'Enter factorial(' + value + '). Keep this call on the stack.',
        {count: frames.length, frames: [...frames]});
    }
    while (frames.length) {
      const value = frames.pop();
      add(value === 1 ? 1 : 2, 'Return from factorial(' + value + '). Its frame leaves the stack.',
        {count: frames.length, frames: [...frames]});
    }
  } else {
    const frames = [];
    for (let value = n; ; value = Math.floor(value / 2)) {
      frames.push(value);
      add(value <= 1 ? 1 : 2, 'Enter halve(' + value + '). Keep its frame alive' +
        (value <= 1 ? ' and reach the base case.' : ' while the next call runs.'),
        {count: frames.length, frames: [...frames]});
      if (value <= 1) break;
    }
    while (frames.length) {
      const value = frames.pop();
      add(value <= 1 ? 1 : 2, 'Return from halve(' + value + '). Its frame leaves the stack.',
        {count: frames.length, frames: [...frames]});
    }
  }
  return steps;
}
