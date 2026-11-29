import { useRef } from 'react';
import {
  Square,
  Circle,
  Type,
  Trash2,
  Star,
  Triangle,
  Pencil,
  Minus,
  MousePointer2,
  ImagePlus,
} from 'lucide-react';

const SHAPE_TOOLS = [
  { type: 'rect',     label: 'Rect',   icon: Square,   mode: 'add' },
  { type: 'circle',   label: 'Circle', icon: Circle,   mode: 'add' },
  { type: 'triangle', label: 'Tri',    icon: Triangle, mode: 'add' },
  { type: 'star',     label: 'Star',   icon: Star,     mode: 'add' },
  { type: 'text',     label: 'Text',   icon: Type,     mode: 'add' },
];

const DRAW_TOOLS = [
  { type: 'pencil', label: 'Pencil', icon: Pencil, mode: 'draw' },
  { type: 'line',   label: 'Line',   icon: Minus,  mode: 'draw' },
];

/**
 * Left vertical toolbar for selecting tools, adding shapes/images, and deleting elements.
 */
function Toolbar({
  activeTool,
  onSelectTool,
  onAddElement,
  onImportImage,
  onDeleteSelected,
  hasSelection,
}) {
  const fileInputRef = useRef(null);

  function handleToolClick(tool) {
    if (tool.mode === 'draw') {
      onSelectTool(activeTool === tool.type ? 'select' : tool.type);
    } else {
      onSelectTool('select');
      onAddElement(tool.type);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onSelectTool('select');
      onImportImage(file);
    }
  }

  function buttonClass(isActive) {
    return [
      'w-11 h-11 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-all duration-100',
      isActive
        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
        : 'border-transparent text-slate-700 hover:border-slate-200 hover:bg-slate-50 active:bg-blue-50 active:border-blue-200',
    ].join(' ');
  }

  return (
    <aside className="w-16 bg-white border-r border-slate-200 py-3 flex flex-col items-center justify-between shrink-0 overflow-y-auto">
      <div className="flex flex-col items-center gap-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
          Tools
        </span>
        <button
          type="button"
          onClick={() => onSelectTool('select')}
          title="Select / Move (V)"
          className={buttonClass(activeTool === 'select')}
        >
          <MousePointer2 className="w-4 h-4" />
          <span className="text-[9px] font-medium">Select</span>
        </button>

        <div className="w-full border-t border-slate-100 my-1" />
        {DRAW_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.type;
          return (
            <button
              key={tool.type}
              type="button"
              onClick={() => handleToolClick(tool)}
              title={`${tool.label} tool`}
              className={buttonClass(isActive)}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[9px] font-medium">{tool.label}</span>
            </button>
          );
        })}

        <div className="w-full border-t border-slate-100 my-1" />
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
          Shapes
        </span>
        {SHAPE_TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.type}
              type="button"
              onClick={() => handleToolClick(tool)}
              title={`Add ${tool.label}`}
              className={buttonClass(false)}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[9px] font-medium">{tool.label}</span>
            </button>
          );
        })}

        {/* Import Image */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Import Image (PNG, JPG, WebP, SVG)"
          className={buttonClass(false)}
        >
          <ImagePlus className="w-4 h-4" />
          <span className="text-[9px] font-medium">Image</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Delete */}
      <div className="flex flex-col items-center gap-2 pt-2 border-t border-slate-100 w-full mt-2">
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
