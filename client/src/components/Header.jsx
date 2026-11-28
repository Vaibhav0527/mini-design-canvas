import { FolderOpen, FilePlus2, Save, Layers3 } from 'lucide-react';

/**
 * Top application bar with canvas title, save status, and file management controls.
 */
function Header({
  canvasName,
  onCanvasNameChange,
  onNewCanvas,
  onSaveCanvas,
  onToggleSavedList,
  isSaving = false,
  hasUnsavedChanges = false,
}) {
  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Brand & Canvas Name */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0">
          <Layers3 className="w-4 h-4" />
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider hidden sm:inline">
            Canvas
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <input
            type="text"
            value={canvasName}
            onChange={(e) => onCanvasNameChange(e.target.value)}
            placeholder="Untitled Canvas"
            aria-label="Canvas name"
            className="text-sm font-semibold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-white rounded px-2 py-1 outline-none transition-colors w-44 sm:w-64 truncate"
          />
          {hasUnsavedChanges && (
            <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium shrink-0">
              Unsaved
            </span>
          )}
        </div>
      </div>

      {/* Right: Canvas Management Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onNewCanvas}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
        >
          <FilePlus2 className="w-4 h-4 text-slate-500" />
          <span className="hidden sm:inline">New</span>
        </button>

        <button
          type="button"
          onClick={onToggleSavedList}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
        >
          <FolderOpen className="w-4 h-4 text-slate-500" />
          <span className="hidden sm:inline">Canvases</span>
        </button>

        <button
          type="button"
          onClick={onSaveCanvas}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : 'Save'}</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
