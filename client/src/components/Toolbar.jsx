import { Square, Circle, Type, Trash2, Star, Triangle } from 'lucide-react';

/**
 * Left vertical toolbar: adds shapes/text and deletes the selected item.
 * Now includes Star and Triangle shape tools.
 */
function Toolbar({ onAddElement, onDeleteSelected, hasSelection }) {
  const tools = [
    { type: 'rect',     label: 'Rect',   icon: Square   },
    { type: 'circle',   label: 'Circle', icon: Circle   },
    { type: 'triangle', label: 'Tri',    icon: Triangle },
    { type: 'star',     label: 'Star',   icon: Star     },
    { type: 'text',     label: 'Text',   icon: Type     },
  ];

  return (
    <aside className="w-16 bg-white border-r border-slate-200 py-3 flex flex-col items-center justify-between shrink-0">
      <div className="flex flex-col items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
          Add
        </span>
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.type}
              type="button"
              onClick={() => onAddElement(tool.type)}
              title={`Add ${tool.label}`}
              className="w-11 h-11 rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-50 active:bg-blue-50 active:border-blue-200 flex flex-col items-center justify-center gap-0.5 text-slate-700 transition-all duration-100"
            >
              <Icon className="w-4 h-4" />
              <span className="text-[9px] font-medium text-slate-500">{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 pt-3 border-t border-slate-100 w-full">
        <button
          type="button"
          onClick={onDeleteSelected}
          disabled={!hasSelection}
          title="Delete selected element (Delete key)"
          className="w-11 h-11 rounded-lg flex flex-col items-center justify-center gap-0.5 text-red-500 hover:bg-red-50 hover:text-red-600 disabled:text-slate-300 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span className="text-[9px] font-medium">Del</span>
        </button>
      </div>
    </aside>
  );
}

export default Toolbar;
