// Each algorithm is a generator that mutates `a` and yields one event per comparison or write.
// The `cmp` helper yields a compare event and returns a < b result.
const ALGORITHMS = [
  {
    name: "버블 정렬", complexity: "O(n²)",
    *run(a) {
      const n = a.length;
      for (let i = 0; i < n - 1; i++) {
        let swapped = false;
        for (let j = 0; j < n - 1 - i; j++) {
          yield { type: "compare", i: j, j: j + 1 };
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            yield { type: "swap", i: j, j: j + 1 };
            swapped = true;
          }
        }
        yield { type: "sorted", i: n - 1 - i };
        if (!swapped) break;
      }
    },
  },
  {
    name: "선택 정렬", complexity: "O(n²)",
    *run(a) {
      const n = a.length;
      for (let i = 0; i < n - 1; i++) {
        let min = i;
        for (let j = i + 1; j < n; j++) {
          yield { type: "compare", i: min, j };
          if (a[j] < a[min]) min = j;
        }
        if (min !== i) {
          [a[i], a[min]] = [a[min], a[i]];
          yield { type: "swap", i, j: min };
        }
        yield { type: "sorted", i };
      }
    },
  },
  {
    name: "삽입 정렬", complexity: "O(n²)",
    *run(a) {
      for (let i = 1; i < a.length; i++) {
        let j = i;
        while (j > 0) {
          yield { type: "compare", i: j - 1, j };
          if (a[j - 1] <= a[j]) break;
          [a[j - 1], a[j]] = [a[j], a[j - 1]];
          yield { type: "swap", i: j - 1, j };
          j--;
        }
      }
    },
  },
  {
    name: "병합 정렬", complexity: "O(n log n)",
    *run(a) {
      function* sort(lo, hi) {
        if (hi - lo < 1) return;
        const mid = (lo + hi) >> 1;
        yield* sort(lo, mid);
        yield* sort(mid + 1, hi);
        const left = a.slice(lo, mid + 1), right = a.slice(mid + 1, hi + 1);
        let i = 0, j = 0, k = lo;
        while (i < left.length && j < right.length) {
          yield { type: "compare", i: lo + i, j: mid + 1 + j };
          a[k] = left[i] <= right[j] ? left[i++] : right[j++];
          yield { type: "write", i: k };
          k++;
        }
        while (i < left.length) { a[k] = left[i++]; yield { type: "write", i: k++ }; }
        while (j < right.length) { a[k] = right[j++]; yield { type: "write", i: k++ }; }
      }
      yield* sort(0, a.length - 1);
    },
  },
  {
    name: "퀵 정렬", complexity: "평균 O(n log n)",
    *run(a) {
      function* sort(lo, hi) {
        if (lo > hi) return;
        if (lo === hi) { yield { type: "sorted", i: lo }; return; }
        // Median-of-three pivot avoids worst case on sorted/reversed input.
        const mid = (lo + hi) >> 1;
        const m = [lo, mid, hi].sort((x, y) => a[x] - a[y])[1];
        [a[m], a[hi]] = [a[hi], a[m]];
        yield { type: "swap", i: m, j: hi };
        const pivot = a[hi];
        let p = lo;
        for (let j = lo; j < hi; j++) {
          yield { type: "compare", i: j, j: hi };
          if (a[j] < pivot) {
            [a[p], a[j]] = [a[j], a[p]];
            yield { type: "swap", i: p, j };
            p++;
          }
        }
        [a[p], a[hi]] = [a[hi], a[p]];
        yield { type: "swap", i: p, j: hi };
        yield { type: "sorted", i: p };
        yield* sort(lo, p - 1);
        yield* sort(p + 1, hi);
      }
      yield* sort(0, a.length - 1);
    },
  },
  {
    name: "힙 정렬", complexity: "O(n log n)", heap: true,
    *run(a) {
      function* siftDown(root, size) {
        while (2 * root + 1 < size) {
          const left = 2 * root + 1, right = left + 1;
          let largest = root;
          yield { type: "compare", i: largest, j: left };
          if (a[left] > a[largest]) largest = left;
          if (right < size) {
            yield { type: "compare", i: largest, j: right };
            if (a[right] > a[largest]) largest = right;
          }
          if (largest === root) break;
          [a[root], a[largest]] = [a[largest], a[root]];
          yield { type: "swap", i: root, j: largest };
          root = largest;
        }
      }

      for (let root = Math.floor(a.length / 2) - 1; root >= 0; root--) {
        yield* siftDown(root, a.length);
      }
      for (let end = a.length - 1; end > 0; end--) {
        [a[0], a[end]] = [a[end], a[0]];
        yield { type: "swap", i: 0, j: end };
        yield { type: "sorted", i: end };
        yield* siftDown(0, end);
      }
      if (a.length > 0) yield { type: "sorted", i: 0 };
    },
  },
];

// Speed slider maps to steps per second on an exponential scale (≈2 to ≈2000).
function speedToStepsPerSecond(s) {
  return 2 * Math.pow(1000, (s - 1) / 99);
}

const MAX_STEPS_PER_FRAME = 500;

// Converts elapsed frame time into whole steps to run, carrying the fractional remainder.
function stepsForFrame(accumulator, dtMs, stepsPerSecond) {
  const total = accumulator + (dtMs / 1000) * stepsPerSecond;
  const whole = Math.floor(total);
  return { steps: Math.min(whole, MAX_STEPS_PER_FRAME), accumulator: total - whole };
}
