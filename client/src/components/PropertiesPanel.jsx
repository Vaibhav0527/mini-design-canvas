import { useEffect, useState } from 'react';
import { AlignLeft, AlignCenter, AlignRight, SlidersHorizontal, ArrowUp, ArrowDown, Layers, Trash2 } from 'lucide-react';
import { BRUSH_TYPES } from '../utils/brushHelper.js';

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#ec4899', '#f43f5e', '#64748b',
  '#0f172a', '#1e293b', '#475569', '#94a3b8',
  '#e2e8f0', '#fef9c3', '#fce7f3', '#ede9fe',
];

const FONT_FAMILIES = [
  'Inter', 'Arial', 'Georgia', 'Times New Roman',
  'Courier New', 'Trebuchet MS', 'Comic Sans MS', 'Impact',
  'Verdana', 'Tahoma', 'Lucida Console', 'Palatino',
];

const FONT_STYLES = [
  { label: 'Normal',      value: 'normal' },
  { label: 'Bold',        value: 'bold' },
  { label: 'Italic',      value: 'italic' },
  { label: 'Bold Italic', value: 'bold italic' },
];

const OPACITY_STEPS = [100, 90, 75, 60, 50, 35, 20, 10];

function NumberField({ label, value, min, max, step = 1, onChange }) {
  const [draft, setDraft] = useState(
    String(Math.round((value ?? 0) * (step < 1 ? 100 : 1)) / (step < 1 ? 100 : 1))
  );

  useEffect(() => {
    setDraft(String(value ?? 0));
  }, [value]);

  function commit(raw) {
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value ?? 0));
      return;
    }
    let clamped = parsed;
    if (min !== undefined) clamped = Math.max(min, clamped);
    if (max !== undefined) clamped = Math.min(max, clamped);
    setDraft(String(clamped));
    if (clamped !== value) onChange(clamped);
  }

  return (
    <label className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 focus-within:border-blue-500 focus-within:bg-white transition-colors cursor-text">
      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide select-none shrink-0 mr-2">
        {label}
      </span>
      <input
        type="number"
        value={draft}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          setDraft(e.target.value);
          const p = parseFloat(e.target.value);
          if (Number.isFinite(p) && (min === undefined || p >= min) && (max === undefined || p <= max)) {
            onChange(p);
          }
        }}
        onBlur={() => commit(draft)}
        className="w-16 text-right text-xs font-medium text-slate-900 bg-transparent outline-none tabular-nums"
      />
    </label>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 pt-1">
      {children}
    </h3>
  );
}

/**
 * Right-hand inspector panel with live two-way property editing.
 */
function PropertiesPanel({
  selectedElement,
  selectedCount = 0,
  onChange,
  onBringForward,
  onSendBackward,
  onDeleteSelected,
  canBringForward = false,
  canSendBackward = false,
}) {
  if (selectedCount > 1) {
    return (
      <aside className="w-72 bg-white border-l border-slate-200 p-5 flex flex-col shrink-0">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">Multi-Selection</h2>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
            {selectedCount} selected
          </span>
        </div>
        <div className="p-3 my-4 rounded-lg bg-blue-50/60 border border-blue-200 text-xs text-blue-900 leading-relaxed">
          Drag inside the selection to move it, or drag a handle to resize it. Shift-click an element to add or remove it from the selection.
        </div>
        <button
          type="button"
          onClick={onDeleteSelected}
          className="w-full py-2 px-3 rounded-md bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          Delete {selectedCount} Elements
        </button>
      </aside>
    );
  }

  if (!selectedElement) {
    return (
      <aside className="w-72 bg-white border-l border-slate-200 p-5 flex flex-col shrink-0">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <SlidersHorizontal className="w-4 h-4 text-slate-500" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Properties</h2>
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

  function set(field, value) {
    onChange(selectedElement.id, { [field]: value });
  }

  const el = selectedElement;
  const supportsFill = el.type !== 'image' && el.type !== 'line' &&
    (el.type !== 'pencil' || !el.strokeType || el.strokeType === 'normal');
  const supportsDimensions = el.type !== 'pencil' && el.type !== 'line';

  return (
    <aside className="w-72 bg-white border-l border-slate-200 overflow-y-auto shrink-0 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 sticky top-0 bg-white z-10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-500" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Properties</h2>
        </div>
        <span className="text-xs font-medium capitalize px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
          {el.type}
        </span>
      </div>

      <div className="p-4 space-y-5 flex-1">
        {/* Position */}
        <section className="space-y-2">
          <SectionTitle>Position</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="X" value={el.x} onChange={(v) => set('x', v)} />
            <NumberField label="Y" value={el.y} onChange={(v) => set('y', v)} />
          </div>
        </section>

        {/* Dimensions */}
        {supportsDimensions && (
          <section className="space-y-2">
            <SectionTitle>Size</SectionTitle>

            {(el.type === 'rect' || el.type === 'triangle' || el.type === 'image') && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="W" value={el.width || 120} min={10} onChange={(v) => set('width', v)} />
                <NumberField label="H" value={el.height || 100} min={10} onChange={(v) => set('height', v)} />
              </div>
            )}
            {el.type === 'circle' && (
              <NumberField label="Radius" value={el.radius || 50} min={10} onChange={(v) => set('radius', v)} />
            )}
            {el.type === 'star' && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Outer R" value={el.outerRadius || 60} min={15} onChange={(v) => set('outerRadius', v)} />
                <NumberField label="Inner R" value={el.innerRadius || 30} min={5} onChange={(v) => set('innerRadius', v)} />
              </div>
            )}
            {el.type === 'text' && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Width" value={el.width || 200} min={20} onChange={(v) => set('width', v)} />
                <NumberField label="Size" value={el.fontSize || 24} min={8} max={200} onChange={(v) => set('fontSize', v)} />
              </div>
            )}
          </section>
        )}

        {/* Corner Radius for Rect & Image */}
        {(el.type === 'rect' || el.type === 'image') && (
          <section className="space-y-2">
            <SectionTitle>Corner Radius</SectionTitle>
            <NumberField label="Radius" value={el.cornerRadius || 0} min={0} max={500} onChange={(v) => set('cornerRadius', v)} />
          </section>
        )}

        {/* Star points */}
        {el.type === 'star' && (
          <section className="space-y-2">
            <SectionTitle>Points</SectionTitle>
            <NumberField label="Points" value={el.numPoints || 5} min={3} max={20} onChange={(v) => set('numPoints', v)} />
          </section>
        )}

        {/* Rotation */}
        <section className="space-y-2">
          <SectionTitle>Rotation</SectionTitle>
          <NumberField label="°" value={el.rotation || 0} onChange={(v) => set('rotation', v)} />
        </section>

        {/* Opacity */}
        <section className="space-y-2">
          <SectionTitle>Opacity</SectionTitle>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={el.opacity !== undefined ? el.opacity : 1}
              onChange={(e) => set('opacity', parseFloat(e.target.value))}
              className="flex-1 h-1.5 accent-blue-600 cursor-pointer"
            />
            <span className="text-xs font-medium text-slate-700 w-9 text-right tabular-nums">
              {Math.round((el.opacity !== undefined ? el.opacity : 1) * 100)}%
            </span>
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {OPACITY_STEPS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => set('opacity', pct / 100)}
                className={`text-[10px] px-1.5 py-0.5 rounded border font-medium transition-colors ${
                  Math.round((el.opacity !== undefined ? el.opacity : 1) * 100) === pct
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </section>

        {/* Fill Color */}
        {supportsFill && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <SectionTitle>Fill Color</SectionTitle>
              {!el.fill ? (
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                  Empty / Hollow
                </span>
              ) : (
                <span className="text-[10px] font-medium text-slate-500">
                  Filled
                </span>
              )}
            </div>

            {/* Solid vs Empty Quick Toggle */}
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-md text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  if (!el.fill) {
                    set('fill', el.stroke || '#3b82f6');
                  }
                }}
                className={`py-1 rounded text-center transition-all ${
                  el.fill ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ● Solid Fill
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(selectedElement.id, {
                    fill: '',
                    stroke: el.stroke || el.fill || '#0f172a',
                    strokeWidth: el.strokeWidth && el.strokeWidth > 0 ? el.strokeWidth : 2,
                  });
                }}
                className={`py-1 rounded text-center transition-all ${
                  !el.fill ? 'bg-white shadow-xs text-blue-600 font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ○ Empty (Hollow)
              </button>
            </div>

            {!el.fill && (
              <p className="text-[11px] text-amber-700 bg-amber-50/70 p-2 rounded border border-amber-200/80 leading-relaxed">
                Shape is currently <strong>empty</strong>. Click any color swatch below or pick a color to fill it!
              </p>
            )}

            <div className="flex items-center gap-2">
              <input
                type="color"
                value={el.fill || '#2563eb'}
                onChange={(e) => set('fill', e.target.value)}
                aria-label="Fill color"
                className="w-9 h-8 p-0.5 rounded border border-slate-200 bg-white cursor-pointer"
              />
              <input
                type="text"
                value={el.fill || ''}
                placeholder="Empty (no fill)"
                onChange={(e) => set('fill', e.target.value)}
                maxLength={7}
                aria-label="Fill hex value"
                className="flex-1 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500 focus:bg-white"
              />
              {el.fill && (
                <button
                  type="button"
                  title="Make Empty (remove fill)"
                  onClick={() => {
                    onChange(selectedElement.id, {
                      fill: '',
                      stroke: el.stroke || el.fill || '#0f172a',
                      strokeWidth: el.strokeWidth && el.strokeWidth > 0 ? el.strokeWidth : 2,
                    });
                  }}
                  className="text-[10px] px-2 py-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0 font-medium"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-8 gap-1 pt-1">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set('fill', color)}
                  title={color}
                  style={{ backgroundColor: color }}
                  className={`w-6 h-6 rounded border-2 transition-transform hover:scale-110 hover:shadow-sm ${
                    el.fill === color ? 'border-slate-900 ring-1 ring-offset-1 ring-slate-500' : 'border-white shadow-sm'
                  }`}
                />
              ))}
            </div>
          </section>
        )}

        {/* Stroke */}
        <section className="space-y-2">
          <SectionTitle>Stroke / Border</SectionTitle>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={el.stroke || '#000000'}
              onChange={(e) => set('stroke', e.target.value)}
              aria-label="Stroke color"
              className="w-9 h-8 p-0.5 rounded border border-slate-200 bg-white cursor-pointer"
            />
            <input
              type="text"
              value={el.stroke || ''}
              onChange={(e) => set('stroke', e.target.value)}
              maxLength={7}
              placeholder="#000000"
              aria-label="Stroke hex value"
              className="flex-1 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>
          <NumberField label="Width" value={el.strokeWidth || 0} min={0} max={36} onChange={(v) => set('strokeWidth', v)} />
        </section>

        {/* Pencil Brush Style */}
        {el.type === 'pencil' && (
          <section className="space-y-2">
            <SectionTitle>Brush Style</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5">
              {BRUSH_TYPES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => set('strokeType', b.id)}
                  title={b.hint}
                  className={`text-xs py-1.5 px-2 rounded border flex items-center gap-1.5 transition-colors ${
                    (el.strokeType || 'normal') === b.id
                      ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{b.icon}</span>
                  <span className="truncate">{b.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Text-specific controls */}
        {el.type === 'text' && (
          <>
            <section className="space-y-2">
              <SectionTitle>Font Family</SectionTitle>
              <div className="grid grid-cols-2 gap-1.5">
                {FONT_FAMILIES.map((font) => (
                  <button
                    key={font}
                    type="button"
                    onClick={() => set('fontFamily', font)}
                    style={{ fontFamily: font }}
                    className={`text-xs py-1.5 px-2 rounded border text-left truncate transition-colors ${
                      (el.fontFamily || 'Inter') === font
                        ? 'bg-blue-50 border-blue-400 text-blue-800 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {font}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Font Style</SectionTitle>
              <div className="grid grid-cols-2 gap-1.5">
                {FONT_STYLES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => set('fontStyle', s.value)}
                    className={`text-xs py-1.5 px-2 rounded border transition-colors ${
                      (el.fontStyle || 'normal') === s.value
                        ? 'bg-blue-50 border-blue-400 text-blue-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                    style={{
                      fontStyle: s.value.includes('italic') ? 'italic' : 'normal',
                      fontWeight: s.value.includes('bold') ? 'bold' : 'normal',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Text Align</SectionTitle>
              <div className="flex items-center gap-1.5">
                {[
                  { value: 'left',   Icon: AlignLeft   },
                  { value: 'center', Icon: AlignCenter },
                  { value: 'right',  Icon: AlignRight  },
                ].map(({ value, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => set('align', value)}
                    className={`flex-1 flex items-center justify-center py-1.5 rounded border transition-colors ${
                      (el.align || 'left') === value
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle>Text Content</SectionTitle>
              <textarea
                rows={3}
                value={el.text ?? ''}
                onChange={(e) => set('text', e.target.value)}
                placeholder="Type here..."
                className="w-full text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-md p-2.5 outline-none focus:border-blue-500 focus:bg-white resize-none"
              />
            </section>
          </>
        )}

        {/* Layer Ordering */}
        <section className="space-y-2">
          <SectionTitle>Layer Order</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onBringForward}
              disabled={!canBringForward}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" /> Forward
            </button>
            <button
              type="button"
              onClick={onSendBackward}
              disabled={!canSendBackward}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5" /> Backward
            </button>
          </div>
        </section>
      </div>
    </aside>
  );
}

export default PropertiesPanel;
