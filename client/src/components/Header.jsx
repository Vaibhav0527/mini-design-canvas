import {
  FolderOpen,
  FilePlus2,
  Save,
  Layers3,
  Undo2,
  Redo2,
  Download,
  Shield,
} from 'lucide-react';
import AccountMenu from './AccountMenu.jsx';

/**
 * Top application bar with canvas title, undo/redo, export PNG, and file controls.
 */
function Header({
  account,
  onAccountChange,
  onOpenAdmin,
  canvasName,
  onCanvasNameChange,
  onNewCanvas,
  onSaveCanvas,
  onToggleSavedList,
  onExportPng,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  isSaving = false,
  hasUnsavedChanges = false,
}) {
  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0">
      {/* Left: Brand & Canvas Name */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0">
          <Layers3 className="w-4 h-4" />
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-slate-400 uppercase tracking-wider hidden md:inline">
            Canvas
          </span>
          <span className="text-slate-300 hidden md:inline">/</span>
          <input
            type="text"
            value={canvasName}
            onChange={(e) => onCanvasNameChange(e.target.value)}
            placeholder="Untitled Canvas"
            aria-label="Canvas name"
            className="text-sm font-semibold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-white rounded px-2 py-1 outline-none transition-colors w-36 sm:w-56 truncate"
          />
          {hasUnsavedChanges && (
            <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium shrink-0">
              Unsaved
            </span>
          )}
        </div>
      </div>

      {/* Right: History, Export & Canvas Management Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center border border-slate-200 rounded-md bg-white overflow-hidden">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 text-slate-700 hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white border-r border-slate-200 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 text-slate-700 hover:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-white transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onExportPng}
          title="Export canvas as PNG"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span className="hidden lg:inline">Export PNG</span>
        </button>

        <button
          type="button"
          onClick={onNewCanvas}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
        >
          <FilePlus2 className="w-4 h-4 text-slate-500" />
          <span className="hidden sm:inline">New</span>
        </button>

        <button
          type="button"
          onClick={onToggleSavedList}
          disabled={isSaving}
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
        {onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Admin dashboard"
            title="Admin dashboard"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Shield className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <span className="hidden xl:inline">Admin dashboard</span>
          </button>
        )}
        <AccountMenu account={account} onAccountChange={onAccountChange} />
      </div>
    </header>
  );
}

export default Header;
