import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Tier 1 Client-Side Quota Defense for Google Maps Platform Demo Key
const dispatchQuotaExceeded = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const win = window as Window & { gm_authFailure?: () => void };
const prevAuthFailure = win.gm_authFailure;
win.gm_authFailure = () => {
  dispatchQuotaExceeded();
  if (typeof prevAuthFailure === 'function') {
    prevAuthFailure();
  }
};

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const joined = args
    .map((arg) => {
      if (typeof arg === 'string') return arg;
      if (arg instanceof Error) return `${arg.name} ${arg.message}`;
      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    })
    .join(' ');

  if (
    /OverQuotaMapError|QuotaExceededError|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT/i.test(
      joined
    )
  ) {
    dispatchQuotaExceeded();
  }

  originalConsoleError(...args);
};

createRoot(document.getElementById('root')!).render(<App />);
