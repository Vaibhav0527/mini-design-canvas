import { SlidersHorizontal } from 'lucide-react';

/**
 * Right-hand inspector panel for editing the currently selected canvas element.
 */
function PropertiesPanel({ selectedElement }) {
  if (!selectedElement) {
    return (
      <aside className="w-72 bg-white border-l border-slate-200 p-5 flex flex-col shrink-0">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <SlidersHorizontal className="w-4 h-4 text-slate-500" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Properties
          </h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-3">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-sm font-medium text-slate-700">No element selected</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Click an element on the canvas or add one from the left toolbar to edit its properties.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-72 bg-white border-l border-slate-200 p-4 overflow-y-auto shrink-0">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Properties
        </h2>
        <span className="text-xs font-medium capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {selectedElement.type}
        </span>
      </div>
      <p className="text-xs text-slate-500 mt-4">
        Interactive property controls will be wired in Part 6.
      </p>
    </aside>
  );
}

export default PropertiesPanel;
