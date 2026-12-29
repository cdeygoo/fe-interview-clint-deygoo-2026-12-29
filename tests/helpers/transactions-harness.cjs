const sourceLoader = require('./load-source.cjs');

// Exercise the real hook and debounce with deterministic React state and time.
// Browser checks separately cover React's rendering and event integration.
module.exports = function transactionsHarness() {
  const cells = [];
  const timers = new Map();
  let cursor = 0;
  let dirty = false;
  let effects = [];
  let now = 0;
  let timerId = 0;
  let resolveFetch;
  let rejectFetch;
  let view;
  const pendingFetch = new Promise((resolve, reject) => {
    resolveFetch = resolve;
    rejectFetch = reject;
  });
  const changed = (previous, deps) => !previous || deps.some((dep, i) => !Object.is(dep, previous.deps[i]));
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in cells)) cells[index] = initial;
      return [cells[index], (value) => {
        if (typeof value === 'function') value = value(cells[index]);
        if (!Object.is(value, cells[index])) {
          cells[index] = value;
          dirty = true;
        }
      }];
    },
    useMemo(factory, deps) {
      const index = cursor++;
      if (changed(cells[index], deps)) cells[index] = { deps, value: factory() };
      return cells[index].value;
    },
    useEffect(effect, deps) {
      const index = cursor++;
      if (changed(cells[index], deps)) {
        const cleanup = cells[index]?.cleanup;
        cells[index] = { deps };
        effects.push(() => {
          cleanup?.();
          cells[index].cleanup = effect();
        });
      }
    },
  };
  const load = sourceLoader({ react }, {
    fetch: () => pendingFetch,
    setTimeout(callback, delay) {
      timers.set(++timerId, { callback, at: now + delay });
      return timerId;
    },
    clearTimeout(id) { timers.delete(id); },
  });
  const { useTransactions } = load('src/hooks/useTransactions.ts');
  function render() {
    do {
      dirty = false;
      cursor = 0;
      view = useTransactions();
      const pending = effects;
      effects = [];
      pending.forEach((effect) => effect());
    } while (dirty);
  }
  render();
  return {
    get view() { return view; },
    get pendingTimers() { return timers.size; },
    search(value) { view.onSearch(value); render(); },
    act(callback) { callback(view); render(); },
    unmount() { cells.forEach((cell) => cell?.cleanup?.()); },
    advance(milliseconds) {
      const end = now + milliseconds;
      while (true) {
        const next = [...timers].filter(([, timer]) => timer.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at;
        timers.delete(next[0]);
        next[1].callback();
        render();
      }
      now = end;
    },
    async loaded(rows) {
      resolveFetch({ ok: true, json: () => Promise.resolve(rows) });
      // Drain the hook's fetch -> json -> state promise chain.
      for (let i = 0; i < 8; i++) await Promise.resolve();
      render();
    },
    async failed(kind = 'http') {
      if (kind === 'network') rejectFetch(new TypeError('Failed to fetch'));
      else resolveFetch({
        ok: kind !== 'http',
        json: () => kind === 'http'
          ? Promise.resolve([])
          : Promise.reject(new SyntaxError('Invalid JSON')),
      });
      for (let i = 0; i < 8; i++) await Promise.resolve();
      render();
    },
  };
};
