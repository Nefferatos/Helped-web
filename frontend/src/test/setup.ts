import "@testing-library/jest-dom";

// Node 26's experimental global Web Storage can leave jsdom's window storage
// unavailable. Keep tests on the browser contract without writing a host file.
let hasLocalStorage = false;
try {
  hasLocalStorage = typeof window.localStorage !== "undefined";
} catch {
  hasLocalStorage = false;
}
if (typeof window !== "undefined" && !hasLocalStorage) {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(String(key)) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(String(key)); },
    setItem: (key, value) => { values.set(String(key), String(value)); },
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
}

// jsdom does not implement ResizeObserver. recharts' ResponsiveContainer calls
// it on mount, so without this stub any page that renders the dashboard chart
// (e.g. HomePage) throws "ResizeObserver is not defined" and the test fails.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}

if (typeof window !== "undefined") Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
