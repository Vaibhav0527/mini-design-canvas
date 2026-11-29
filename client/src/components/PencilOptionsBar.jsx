import { Sparkles, Palette, CircleDot } from 'lucide-react';
import { BRUSH_TYPES } from '../utils/brushHelper.js';

const QUICK_COLORS = [
  '#0f172a', '#ef4444', '#f59e0b', '#10b981',
  '#3b82f6', '#8b5cf6', '#ec4899', '#ffffff',
];

const QUICK_SIZES = [1, 2, 4, 8, 14, 24];

/**
 * Floating bar displayed when the Pencil tool is active or a pencil stroke is selected.
 * Allows quick configuration of brush style (Normal, Sparkle, Neon, Marker, etc.),
 * stroke thickness, stroke color, and opacity.
 */
function PencilOptionsBar({
  brushType = 'normal',
  onChangeBrushType,
  strokeWidth = 3,
  onChangeStrokeWidth,
  strokeColor = '#0f172a',
  onChangeStrokeColor,
  opacity = 1,
  onChangeOpacity,
}) {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg rounded-xl px-3.5 py-2 flex items-center gap-3 text-xs select-none max-w-[95vw] overflow-x-auto">
      {/* Brush Type Selector */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          Brush
        </span>
        <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
          {BRUSH_TYPES.map((b) => {
            const isActive = brushType === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onChangeBrushType(b.id)}
                title={`${b.label}: ${b.hint}`}
                className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <span>{b.icon}</span>
                <span className="hidden sm:inline">{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-5 w-px bg-slate-200 shrink-0" />

      {/* Thickness / Size Selector */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Size
        </span>
        <div className="flex items-center gap-1">
          {QUICK_SIZES.map((sz) => {
            const isSelected = strokeWidth === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeStrokeWidth(sz)}
                title={`${sz}px thickness`}
                className={`w-6 h-6 rounded flex items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span className="text-[10px]">{sz}</span>
              </button>
            );
          })}
          <input
            type="range"
            min={1}
            max={36}
            value={strokeWidth}
            onChange={(e) => onChangeStrokeWidth(Number(e.target.value))}
            title={`Adjust size: ${strokeWidth}px`}
            className="w-16 accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer ml-1"
          />
          <span className="text-[10px] tabular-nums font-semibold text-slate-600 w-5 text-right">
            {strokeWidth}p
          </span>
        </div>
      </div>

      <div className="h-5 w-px bg-slate-200 shrink-0" />

      {/* Color Selector */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-0.5">
          <Palette className="w-3 h-3 text-slate-500" />
          Color
        </span>
        <div className="flex items-center gap-1">
          {QUICK_COLORS.map((c) => {
            const isSelected = strokeColor.toLowerCase() === c.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChangeStrokeColor(c)}
                title={`Set color to ${c}`}
                className={`w-5 h-5 rounded-full border border-slate-300 transition-transform ${
                  isSelected ? 'ring-2 ring-blue-500 scale-110 shadow-xs' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
              />
            );
          })}

          {/* Native Color Picker */}
          <label title="Custom Color" className="cursor-pointer ml-0.5">
            <span
              className="block w-5 h-5 rounded-full border border-slate-300 shadow-xs ring-1 ring-slate-200"
              style={{ backgroundColor: strokeColor }}
            />
            <input
              type="color"
              value={strokeColor}
              onChange={(e) => onChangeStrokeColor(e.target.value)}
              className="sr-only"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

export default PencilOptionsBar;
