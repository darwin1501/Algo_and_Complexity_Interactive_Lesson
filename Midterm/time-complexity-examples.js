// Each source is a complete Java program. Setup is excluded from the growth model.
window.GROWTH_EXAMPLES = [
  {
    key:'constant', label:'O(1)', name:'Constant', algorithm:'Direct array access',
    max:10000, initial:10, model:n=>1,
    explanation:'Reading a known array position takes the same number of operations regardless of the array length.',
    structure:'The return statement reads one element using its index. Filling and displaying the example array are setup and output, excluded from the graph.',
    focus:['return values[index]'],
    source:`import java.util.Arrays;

public class Main {
    static int readAt(int[] values, int index) {
        // One indexed access, independent of array length.
        return values[index];
    }

    public static void main(String[] args) {
        int n = 10;
        int[] values = new int[n];
        // Setup: fill the array with 0 through n - 1.
        for (int i = 0; i < n; i++) values[i] = i;
        values[n - 1] = 42;
        // Show the filled array. Limit the display to 20 values.
        System.out.println("Array: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        if (n > 20) System.out.println("Showing the first 20 values.");
        System.out.println("Value: " + readAt(values, n - 1));
    }
}`
  },
  {
    key:'log', label:'O(log n)', name:'Logarithmic', algorithm:'Binary search',
    max:10000, initial:10, model:n=>Math.floor(Math.log2(n))+1,
    explanation:'Binary search halves the remaining sorted search range after each comparison.',
    structure:'The middle index splits the range. Moving low or high past it removes half of the candidates.',
    focus:['while (low <= high)', 'int mid =', 'low = mid + 1', 'high = mid - 1'],
    source:`import java.util.Arrays;

public class Main {
    static int search(int[] values, int target) {
        int low = 0;
        int high = values.length - 1;
        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (values[mid] == target) return mid;
            // Keep only the half that can contain the target.
            if (values[mid] < target) low = mid + 1;
            else high = mid - 1;
        }
        return -1; // The target is absent.
    }

    public static void main(String[] args) {
        int n = 10;
        int[] values = new int[n];
        // Setup: create a sorted array.
        for (int i = 0; i < n; i++) values[i] = i;
        // Display the filled array, showing up to 20 values.
        System.out.println("Array: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        if (n > 20) System.out.println("Showing the first 20 values.");
        // Change this number to search for a different value.
        int target = 7;
        System.out.println("Search target: " + target);
        System.out.println("Index: " + search(values, target));
    }
}`
  },
  {
    key:'linear', label:'O(n)', name:'Linear', algorithm:'Linear search',
    max:10000, initial:10, model:n=>n,
    explanation:'Linear search checks elements in order. In the worst case it checks all n elements.',
    structure:'The for loop visits one array element per iteration until it finds the target or reaches the end.',
    focus:['for (int i = 0; i < values.length', 'if (values[i] == target)'],
    source:`import java.util.Arrays;

public class Main {
    static int search(int[] values, int target) {
        // Visit each element until the target is found.
        for (int i = 0; i < values.length; i++) {
            if (values[i] == target) return i;
        }
        return -1;
    }

    public static void main(String[] args) {
        int n = 10;
        int[] values = new int[n];
        // Setup: fill the array with 0 through n - 1.
        for (int i = 0; i < n; i++) values[i] = i;
        // Display the filled array, showing up to 20 values.
        System.out.println("Array: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        if (n > 20) System.out.println("Showing the first 20 values.");
        // Change this number to search for a different value.
        int target = 7;
        System.out.println("Search target: " + target);
        System.out.println("Index: " + search(values, target));
    }
}`
  },
  {
    key:'linearithmic', label:'O(n log n)', name:'Linearithmic', algorithm:'Merge sort',
    max:10000, initial:10, model:n=>n*Math.log2(n),
    explanation:'Merge sort divides the array into halves and merges the sorted halves. Each level processes n elements across about log n levels.',
    structure:'The two recursive calls split the input. The merge loops copy elements back in sorted order at each level.',
    focus:['mergeSort(values, temp, left, mid)', 'mergeSort(values, temp, mid + 1, right)', 'while (i <= mid', 'while (j <= right)', 'while (i <= mid)'],
    source:`import java.util.Arrays;

public class Main {
    static void mergeSort(int[] values, int[] temp,
                          int left, int right) {
        if (left >= right) return;
        int mid = left + (right - left) / 2;
        // Sort both halves recursively.
        mergeSort(values, temp, left, mid);
        mergeSort(values, temp, mid + 1, right);
        merge(values, temp, left, mid, right);
    }

    static void merge(int[] a, int[] temp, int left,
                      int mid, int right) {
        int i = left, j = mid + 1, k = left;
        // Merge both sorted halves.
        while (i <= mid && j <= right) {
            if (a[i] <= a[j]) temp[k++] = a[i++];
            else temp[k++] = a[j++];
        }
        while (i <= mid) temp[k++] = a[i++];
        while (j <= right) temp[k++] = a[j++];
        for (int p = left; p <= right; p++) a[p] = temp[p];
    }

    public static void main(String[] args) {
        int n = 10;
        int[] values = new int[n];
        // Fill the array in descending order.
        for (int i = 0; i < n; i++) values[i] = n - i;
        System.out.println("Before sorting: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        mergeSort(values, new int[n], 0, n - 1);
        // Show the sorted values, up to the first 20.
        System.out.println("After sorting: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        if (n > 20) System.out.println("Showing the first 20 values.");
    }
}`
  },
  {
    key:'bubble', label:'O(n²)', name:'Bubble sort', algorithm:'Bubble sort',
    max:1000, initial:10, model:n=>n*(n-1)/2,
    explanation:'Bubble sort repeatedly compares adjacent values and swaps them when they are out of order. Each pass places the largest remaining value at the end.',
    structure:'The outer loop shortens the unsorted range. The inner loop compares neighboring elements, giving n(n − 1)/2 comparisons.',
    focus:['for (int end = values.length - 1;', 'for (int i = 0; i < end;', 'if (values[i] > values[i + 1])'],
    source:`import java.util.Arrays;

public class Main {
    static void bubbleSort(int[] values) {
        for (int end = values.length - 1; end > 0; end--) {
            for (int i = 0; i < end; i++) {
                // Swap neighbors that are in the wrong order.
                if (values[i] > values[i + 1]) {
                    int temp = values[i];
                    values[i] = values[i + 1];
                    values[i + 1] = temp;
                }
            }
        }
    }

    public static void main(String[] args) {
        int n = 10;
        int[] values = new int[n];
        // Prepare a descending array.
        for (int i = 0; i < n; i++) values[i] = n - i;
        System.out.println("Before: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        bubbleSort(values);
        System.out.println("Sorted: " + Arrays.toString(
            Arrays.copyOf(values, Math.min(n, 20))));
        if (n > 20) System.out.println("Showing the first 20 values.");
    }
}`
  },
  {
    key:'square', label:'O(n²)', name:'Quadratic', algorithm:'Pairs with nested loops',
    max:1000, initial:5, model:n=>n*n,
    explanation:'The outer loop runs n times and the inner loop runs n times for each outer iteration.',
    structure:'The nested for loops visit every ordered pair. Doubling n multiplies the number of pairs by four.',
    focus:['for (int i = 0; i < n; i++)', 'for (int j = 0; j < n; j++)'],
    source:`public class Main {
    public static void main(String[] args) {
        int n = 5;
        long pairs = 0;
        // For each i, visit every j.
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                pairs++;
            }
        }
        System.out.println("Pairs: " + pairs);
    }
}`
  },
  {
    key:'cubic', label:'O(n³)', name:'Cubic', algorithm:'Triples with nested loops',
    max:100, initial:5, model:n=>n*n*n,
    explanation:'Three nested loops each run n times, producing n × n × n triples.',
    structure:'The innermost loop runs for every combination of i and j. Doubling n multiplies the work by eight.',
    focus:['for (int i = 0; i < n; i++)', 'for (int j = 0; j < n; j++)', 'for (int k = 0; k < n; k++)'],
    source:`public class Main {
    public static void main(String[] args) {
        int n = 5;
        long triples = 0;
        // Visit every ordered triple.
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                for (int k = 0; k < n; k++) {
                    triples++;
                }
            }
        }
        System.out.println("Triples: " + triples);
    }
}`
  },
  {
    key:'exponential', label:'O(2ⁿ)', name:'Exponential', algorithm:'Recursive Fibonacci',
    max:30, initial:10, model:n=>Math.pow(2,n),
    explanation:'Naive Fibonacci repeats smaller calculations in two recursive branches. O(2ⁿ) is an upper bound; the tighter growth is Θ(φⁿ).',
    structure:'The two recursive calls form a branching tree. The graph shows the 2ⁿ upper-bound model, which is not the exact call count.',
    focus:['return fibonacci(n - 1) + fibonacci(n - 2)'],
    source:`public class Main {
    static long fibonacci(int n) {
        if (n <= 1) return n;
        // Each call branches into two smaller calls.
        return fibonacci(n - 1) + fibonacci(n - 2);
    }

    public static void main(String[] args) {
        int n = 10;
        if (n < 0 || n > 30) {
            System.out.println("Choose n from 0 to 30.");
            return;
        }
        System.out.println("Fibonacci: " + fibonacci(n));
    }
}`
  },
  {
    key:'factorial', label:'O(n!)', name:'Factorial', algorithm:'Generate permutations',
    max:9, initial:4, model:n=>{let v=1;for(let i=2;i<=n;i++)v*=i;return v;},
    explanation:'There are n! possible arrangements of n distinct values. This generator visits every permutation and prints only the first five.',
    structure:'The loop chooses each remaining value, then recurses. Swapping back restores the array for the next choice. Printing is limited to keep output readable.',
    focus:['for (int i = position; i < values.length; i++)', 'permute(values, position + 1)'],
    source:`import java.util.Arrays;

public class Main {
    static long count = 0;

    static void swap(int[] a, int i, int j) {
        int temp = a[i];
        a[i] = a[j];
        a[j] = temp;
    }

    static void permute(int[] values, int position) {
        if (position == values.length) {
            count++;
            if (count <= 5) System.out.println(Arrays.toString(values));
            return;
        }
        // Choose each remaining value, then undo the swap.
        for (int i = position; i < values.length; i++) {
            swap(values, position, i);
            permute(values, position + 1);
            swap(values, position, i);
        }
    }

    public static void main(String[] args) {
        int n = 4;
        if (n < 1 || n > 9) {
            System.out.println("Choose n from 1 to 9.");
            return;
        }
        int[] values = new int[n];
        for (int i = 0; i < n; i++) values[i] = i + 1;
        System.out.println("Starting array: " + Arrays.toString(values));
        permute(values, 0);
        System.out.println("Total permutations: " + count);
    }
}`
  }
];
