import { useId, useRef, useState } from 'react';
import { CircleUserRound, Shield, X } from 'lucide-react';
import { signOut, submitAccount } from '../api/authApi.js';

const modes = {
  login: { title: 'Sign in', action: 'Sign in', path: 'login' },
  user: { title: 'Create account', action: 'Create user account', path: 'register/user' },
};

const inputStyle = 'w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function AccountMenu({ account, onAccountChange }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [mode, setMode] = useState('login');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function openAccount() {
    setMode('login');
    setError('');
    dialogRef.current.showModal();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    try {
      const account = await submitAccount(modes[mode].path, credentials);
      dialogRef.current?.close();
      onAccountChange(account);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  async function handleSignOut() {
    setPending(true);
    setError('');
    try {
      await signOut();
      dialogRef.current?.close();
      onAccountChange(null);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  const roleLabel = account?.role === 'admin' ? 'Admin' : 'User';
  const AccountIcon = account?.role === 'admin' ? Shield : CircleUserRound;
  const isRegistration = mode !== 'login';

  return (
    <>
      <button
        type="button"
        aria-label="Account"
        aria-haspopup="dialog"
        title={account ? `${roleLabel} account` : 'Account'}
        onClick={openAccount}
        className={account
          ? 'inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50'
          : 'inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700'}
      >
        <AccountIcon className={`h-4 w-4 ${account ? 'text-blue-600' : 'text-white'}`} aria-hidden="true" />
        {account ? <span className="hidden xl:inline">{roleLabel}</span> : <span>Sign in or register</span>}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/40"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        onClose={(event) => event.currentTarget.querySelector('form')?.reset()}
        onKeyDown={(event) => event.stopPropagation()}
        onPaste={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold">{account ? 'Your account' : modes[mode].title}</h2>
          <button
            type="button"
            aria-label="Close account"
            onClick={() => dialogRef.current.close()}
            disabled={pending}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {!account && (
            <div role="group" aria-label="Account options" className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
              {Object.entries(modes).map(([key, option]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  disabled={pending}
                  onClick={() => { setMode(key); setError(''); }}
                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium ${mode === key ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {option.title}
                </button>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          {account ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{account.name}</p>
                  <p className="break-words text-sm text-slate-600">{account.email}</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">{roleLabel}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={pending}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                {pending ? 'Signing out…' : 'Sign out'}
              </button>
            </>
          ) : (
            <form key={mode} onSubmit={handleSubmit} className="space-y-3">
              {isRegistration && (
                <label className="block space-y-1 text-sm font-medium">
                  <span>Full name</span>
                  <input name="name" autoComplete="name" required maxLength={80} className={inputStyle} />
                </label>
              )}
              <label className="block space-y-1 text-sm font-medium">
                <span>Email</span>
                <input name="email" type="email" autoComplete="username" required maxLength={254} className={inputStyle} />
              </label>
              <label className="block space-y-1 text-sm font-medium">
                <span>Password</span>
                <input
                  name="password"
                  type="password"
                  autoComplete={isRegistration ? 'new-password' : 'current-password'}
                  required
                  minLength={isRegistration ? 8 : undefined}
                  maxLength={128}
                  className={inputStyle}
                />
                {isRegistration && <span className="block text-xs font-normal text-slate-500">Use at least 8 characters.</span>}
              </label>
              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {pending ? 'Please wait…' : modes[mode].action}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
