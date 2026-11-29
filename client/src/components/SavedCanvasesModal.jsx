import { Trash2, FolderOpen, X, RefreshCw } from 'lucide-react';

/**
 * Drawer/Modal displaying all saved canvases from MongoDB with open & delete actions.
 */
function SavedCanvasesModal({
  isOpen,
  canvases,
  activeCanvasId,
  isLoading,
  error,
  onClose,
  onRefresh,
  onOpenCanvas,
  onDeleteCanvas,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Saved Canvases</h2>
            <p className="text-xs text-slate-500">Select a saved design to open or delete</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh list"
              className="text-slate-500 hover:text-slate-700 p-1.5 rounded hover:bg-slate-100"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1.5 rounded hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {error && (
            <div className="mb-3 p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-amber-950">
                    {error.includes('SSL') || error.includes('alert number 80') || error.includes('whitelist')
                      ? 'MongoDB Atlas Network Access Blocked'
                      : 'Database Connection Issue'}
                  </p>
                  <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                    {error.includes('SSL') || error.includes('alert number 80') || error.includes('whitelist')
                      ? 'Atlas is refusing the SSL handshake because your current IP is not whitelisted. In MongoDB Atlas dashboard → Network Access → Add IP Address → select "Allow Access From Anywhere" (0.0.0.0/0). Your local designs are safe below.'
                      : error}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="font-semibold underline shrink-0 text-amber-900 hover:text-amber-950 text-xs"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {isLoading && canvases.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading saved canvases...
            </div>
          ) : canvases.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700">No saved canvases yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Design something on the canvas and click <strong>Save</strong> to store it.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              {canvases.map((canvas) => {
                const isActive = canvas._id === activeCanvasId;
                const updatedDate = canvas.updatedAt ? new Date(canvas.updatedAt).toLocaleString() : 'Just now';
                return (
                  <li
                    key={canvas._id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                      isActive ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {canvas.name}
                        </span>
                        {canvas.isLocal ? (
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            Local
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                            Cloud
                          </span>
                        )}
                        {isActive && (
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {canvas.elements?.length || 0} elements · Updated {updatedDate}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenCanvas(canvas._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCanvas(canvas._id)}
                        title="Delete canvas"
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded border border-transparent hover:border-red-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default SavedCanvasesModal;
