import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw, Search, Shield, ShieldCheck, ShieldOff, Trash2 } from 'lucide-react';
import { deleteUserAccount, fetchAccounts, setUserAccess } from '../api/adminApi.js';
import AccountMenu from './AccountMenu.jsx';

const statuses = {
  active: { label: 'Active', icon: ShieldCheck, color: 'bg-emerald-50 text-emerald-800' },
  suspended: { label: 'Suspended', icon: ShieldOff, color: 'bg-rose-50 text-rose-800' },
};
const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const actionStyle = 'rounded-md border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50';

export default function AdminDashboard({ account, onAccountChange, onOpenEditor }) {
  const [accounts, setAccounts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    setConfirmation(null);
    try {
      setAccounts(await fetchAccounts());
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function manageUser(item, action) {
    setBusyId(item.id);
    setConfirmation(null);
    setError('');
    setNotice('');
    try {
      if (action === 'delete') {
        await deleteUserAccount(item.id);
        setAccounts((current) => current.filter((row) => row.id !== item.id));
        setNotice(`Deleted the account for ${item.name}.`);
      } else {
        const updated = await setUserAccess(item.id, action);
        setAccounts((current) => current.map((row) => row.id === updated.id ? updated : row));
        setNotice(`Canvas access ${action === 'active' ? 'restored' : 'suspended'} for ${updated.name}.`);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusyId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const visible = accounts.filter((item) => (
    (filter === 'all' || item.status === filter) &&
    `${item.name} ${item.email}`.toLowerCase().includes(query)
  )).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || a.name.localeCompare(b.name));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white"><Shield className="h-4 w-4" aria-hidden="true" /></span>
            Admin dashboard
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onOpenEditor} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700">
              Open canvas <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <AccountMenu account={account} onAccountChange={onAccountChange} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Canvas access</h1>
        <p className="mt-2 text-sm text-slate-600">Manage user accounts and their access to the canvas editor.</p>

        <div className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.entries(statuses).map(([status, { label, icon: Icon, color }]) => (
            <button
              type="button"
              key={status}
              aria-pressed={filter === status}
              onClick={() => setFilter(filter === status ? 'all' : status)}
              className={`flex items-center gap-3 rounded-xl border bg-white p-4 text-left hover:border-blue-400 ${filter === status ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200'}`}
            >
              <span className={`grid h-9 w-9 place-items-center rounded-lg ${color}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
              <span className="flex-1 text-sm font-medium">{label}</span>
              <span className="text-2xl font-semibold tabular-nums">{loading && !accounts.length ? '–' : accounts.filter((item) => item.status === status).length}</span>
            </button>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white" aria-labelledby="accounts-title">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <h2 id="accounts-title" className="font-semibold">Accounts</h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-1.5 focus-within:border-blue-500">
                <Search className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <input aria-label="Search accounts" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)} className="w-40 outline-none" />
              </label>
              <select aria-label="Filter by status" value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5">
                <option value="all">All statuses</option>
                {Object.entries(statuses).map(([status, { label }]) => <option key={status} value={status}>{label}</option>)}
              </select>
              <button type="button" onClick={refresh} disabled={loading || busyId !== null} className={actionStyle} aria-label="Refresh accounts" title="Refresh accounts">
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            </div>
          </div>
          {error && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">{error}</p>}
          {notice && <p role="status" className="border-b border-emerald-100 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  {['Account', 'Role', 'Status', 'Registered', 'Actions'].map((heading) => <th key={heading} scope="col" className="px-4 py-2.5 font-medium">{heading}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((item) => {
                  const status = statuses[item.status];
                  return (
                    <tr key={item.id} className="align-middle">
                      <td className="max-w-xs px-4 py-3"><div className="break-words font-medium">{item.name}</div><div className="break-all text-slate-500">{item.email}</div></td>
                      <td className="px-4 py-3">{item.role === 'admin' ? 'Admin' : 'User'}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${status.color}`}>{status.label}</span></td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{item.createdAt ? dateFormatter.format(new Date(item.createdAt)) : '—'}</td>
                      <td className="px-4 py-3">
                        {item.role === 'user' && (confirmation?.id === item.id ? (
                          <div className="space-y-2">
                            {confirmation.action === 'delete' && (
                              <p className="text-xs text-rose-800">Permanently delete this account?</p>
                            )}
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={loading || busyId !== null}
                                className="rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white hover:bg-rose-800 disabled:opacity-50"
                                onClick={() => manageUser(item, confirmation.action)}
                              >
                                {confirmation.action === 'delete' ? 'Confirm deletion' : 'Confirm suspension'}
                              </button>
                              <button type="button" className={actionStyle} onClick={() => setConfirmation(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              className={actionStyle}
                              disabled={loading || busyId !== null}
                              onClick={() => item.status === 'active'
                                ? setConfirmation({ id: item.id, action: 'suspended' })
                                : manageUser(item, 'active')}
                            >
                              {busyId === item.id ? 'Updating…' : item.status === 'active' ? 'Suspend access' : 'Restore access'}
                            </button>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                              disabled={loading || busyId !== null}
                              onClick={() => setConfirmation({ id: item.id, action: 'delete' })}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete account
                            </button>
                          </div>
                        ))}
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">{loading ? 'Loading accounts…' : error ? 'Account list unavailable.' : 'No matching accounts.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
