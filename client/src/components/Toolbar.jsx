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
  PaintBucket,
} from 'lucide-react';

const SHAPE_TOOLS = [
  { type: 'rect',     label: 'Rect',   icon: Square,   mode: 'draw' },
  { type: 'circle',   label: 'Circle', icon: Circle,   mode: 'draw' },
  { type: 'triangle', label: 'Tri',    icon: Triangle, mode: 'draw' },
  { type: 'star',     label: 'Star',   icon: Star,     mode: 'draw' },
  { type: 'text',     label: 'Text',   icon: Type,     mode: 'add' },
];

const DRAW_TOOLS = [
  { type: 'pencil', label: 'Pencil', icon: Pencil,      mode: 'draw' },
  { type: 'line',   label: 'Line',   icon: Minus,       mode: 'draw' },
  { type: 'bucket', label: 'Fill',   icon: PaintBucket, mode: 'draw' },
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
  shapeStyle = 'solid',
  onToggleShapeStyle,
  bucketColor = '#3b82f6',
  onChangeBucketColor,
  pencilColor = '#0f172a',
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
            <div key={tool.type} className="relative flex flex-col items-center">
              <button
                type="button"
                onClick={() => handleToolClick(tool)}
                title={`${tool.label} tool`}
                className={buttonClass(isActive)}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9px] font-medium">{tool.label}</span>
              </button>

              {/* Bucket color indicator pill */}
              {tool.type === 'bucket' && (
                <label
                  title="Change Fill Color"
                  className="cursor-pointer -mt-1 z-10"
                >
                  <span
                    className="block w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: bucketColor }}
                  />
                  <input
                    type="color"
                    value={bucketColor}
                    onChange={(e) => onChangeBucketColor?.(e.target.value)}
                    className="sr-only"
                  />
                </label>
              )}

              {/* Pencil color indicator pill */}
              {tool.type === 'pencil' && (
                <span
                  title="Active Pencil Color"
                  className="block w-3 h-3 rounded-full border border-white shadow-xs -mt-1 z-10"
                  style={{ backgroundColor: pencilColor }}
                />
              )}
            </div>
          );
        })}

        <div className="w-full border-t border-slate-100 my-1" />

        {/* Solid vs Empty Shape Toggle */}
        <div className="flex flex-col items-center gap-0.5 my-0.5">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Shapes
          </span>
          <button
            type="button"
            onClick={onToggleShapeStyle}
            title={shapeStyle === 'solid' ? 'Adding Solid shapes (click to switch to Empty outlines)' : 'Adding Empty outline shapes (click to switch to Solid)'}
            className={`text-[8px] font-semibold px-1.5 py-0.5 rounded-full border transition-all ${
              shapeStyle === 'hollow'
                ? 'bg-amber-50 text-amber-700 border-amber-300'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {shapeStyle === 'hollow' ? '○ Empty' : '● Solid'}
          </button>
        </div>
        {SHAPE_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.type;
          return (
            <button
              key={tool.type}
              type="button"
              onClick={() => handleToolClick(tool)}
              title={tool.mode === 'draw' ? `Draw ${tool.label} (click & drag on canvas)` : `Add ${tool.label}`}
              className={buttonClass(isActive)}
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
