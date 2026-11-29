import { useState } from 'react';
import { X } from 'lucide-react';

/**
 * Clean modal dialog for creating a new named canvas.
 * Shows inline errors clearly if backend sync has issues.
 */
function NewCanvasModal({ isOpen, isSubmitting, error, onClose, onCreate }) {
  const [name, setName] = useState('');

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, () => setName(''));
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg w-full max-w-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Create New Canvas</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="new-canvas-name" className="block text-xs font-medium text-slate-600 mb-1.5">
              Canvas Name
            </label>
            <input
              id="new-canvas-name"
              type="text"
              autoFocus
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Landing Page Wireframe"
              className="w-full text-sm text-slate-900 bg-white border border-slate-300 rounded-md px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="px-3.5 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Canvas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default NewCanvasModal;
