import { useEffect, useRef, useState } from 'react';
import { Layers3, LockKeyhole, ShieldAlert } from 'lucide-react';
import App from '../App.jsx';
import { loadSession } from '../api/authApi.js';
import AccountMenu from './AccountMenu.jsx';
import AdminDashboard from './AdminDashboard.jsx';

const visibilityInterval = 15000;
const accessError = 'We could not verify your access. Check your connection and try again.';

// A synthetic guest account used when the backend is unreachable.
const GUEST_ACCOUNT = { id: 'guest', name: 'Guest', email: '', role: 'user', status: 'active' };

export default function AccessGate() {
  const [account, setAccount] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [viewEditor, setViewEditor] = useState(false);
  // When backend is down we still let users draw (local-only mode).
  const [guestMode, setGuestMode] = useState(false);
  const requestRef = useRef(null);

  async function refreshAccess() {
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    const timeout = window.setTimeout(() => {
      if (request.signal.aborted) return;
      request.abort();
      // Backend unreachable — open in guest/local mode instead of blocking.
      setAccount(GUEST_ACCOUNT);
      setGuestMode(true);
      setError('');
      setChecking(false);
    }, 7000);
    try {
      const user = await loadSession(request.signal);
      if (request.signal.aborted) return;
      setAccount(user);
      setGuestMode(false);
      setError('');
      if (!user) setViewEditor(false);
    } catch {
      if (request.signal.aborted) return;
      // Backend unreachable — allow guest access with local storage only.
      setAccount(GUEST_ACCOUNT);
      setGuestMode(true);
      setError('');
    } finally {
      window.clearTimeout(timeout);
      if (!request.signal.aborted) setChecking(false);
    }
  }

  useEffect(() => {
    refreshAccess();
    const timer = window.setInterval(() => {
      if (!document.hidden) refreshAccess();
    }, visibilityInterval);
    window.addEventListener('focus', refreshAccess);
    window.addEventListener('canvas-access-changed', refreshAccess);
    const onVisibilityChange = () => { if (!document.hidden) refreshAccess(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      requestRef.current?.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshAccess);
      window.removeEventListener('canvas-access-changed', refreshAccess);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  function handleAccountChange(user) {
    requestRef.current?.abort();
    setAccount(user);
    setGuestMode(false);
    setError('');
    setChecking(false);
    setViewEditor(false);
  }

  // Open editor whenever we have an active account (real login or guest mode).
  if (!checking && account?.status === 'active') {
    const isAdmin = account.role === 'admin' && !guestMode;
    return (
      <>
        {isAdmin && !viewEditor && <AdminDashboard account={account} onAccountChange={handleAccountChange} onOpenEditor={() => setViewEditor(true)} />}
        <div hidden={isAdmin && !viewEditor}>
          <App key={account.id} account={account} onAccountChange={handleAccountChange} editorActive={!isAdmin || viewEditor} onOpenAdmin={isAdmin ? () => setViewEditor(false) : undefined} />
        </div>
      </>
    );
  }

  let title = 'Sign in to Canvas';
  let description = 'Sign in or create an account to open the canvas editor.';
  let Icon = LockKeyhole;
  if (checking) {
    title = 'Checking access';
    description = 'Verifying your account session.';
  } else if (error) {
    title = 'Access check unavailable';
    description = error;
    Icon = ShieldAlert;
  } else if (account?.status === 'suspended') {
    title = 'Canvas access suspended';
    description = 'Contact your administrator to restore access.';
    Icon = ShieldAlert;
  }

  return (
    <main className="canvas-dot-grid grid min-h-screen place-items-center p-4 text-slate-900">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9" aria-labelledby="access-title">
        <div className="mb-7 flex items-center gap-2.5 text-sm font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white"><Layers3 className="h-4 w-4" aria-hidden="true" /></span>
          Mini Design Canvas
        </div>
        <Icon className="mb-3 h-5 w-5 text-blue-600" aria-hidden="true" />
        <h1 id="access-title" className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        {!checking && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(account || !error) && <AccountMenu account={account} onAccountChange={handleAccountChange} />}
            {(account || error) && (
              <button type="button" onClick={refreshAccess} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Check access
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
