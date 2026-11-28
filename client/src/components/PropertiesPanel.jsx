import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react';

const PRESET_COLORS = ['#2563eb', '#0f172a', '#10b981', '#f59e0b', '#ef4444', '#64748b'];

function NumberField({ label, value, min, max, onChange }) {
  const [draft, setDraft] = useState(String(Math.round(value ?? 0)));

  useEffect(() => {
    setDraft(String(Math.round(value ?? 0)));
  }, [value]);

  function commitValue(raw) {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || raw === '') {
      setDraft(String(Math.round(value ?? 0)));
      return;
    }
    let clamped = Math.round(parsed);
    if (min !== undefined) clamped = Math.max(min, clamped);
    if (max !== undefined) clamped = Math.min(max, clamped);
    setDraft(String(clamped));
    onChange(clamped);
  }

  return (
    <label className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 focus-within:border-blue-500 focus-within:bg-white transition-colors">
      <span className="text-xs font-medium text-slate-400 select-none">{label}</span>
      <input
        type="number"
        value={draft}
        min={min}
        max={max}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          const parsed = Number(raw);
          if (raw !== '' && Number.isFinite(parsed)) {
            if ((min === undefined || parsed >= min) && (max === undefined || parsed <= max)) {
              onChange(Math.round(parsed));
            }
          }
        }}
        onBlur={() => commitValue(draft)}
        className="w-16 text-right text-xs font-medium text-slate-900 bg-transparent outline-none tabular-nums"
      />
    </label>
  );
}

/**
 * Right-hand inspector panel providing live two-way editing and layer order controls.
 */
function PropertiesPanel({
  selectedElement,
  onChange,
  onBringForward,
  onSendBackward,
  canBringForward = false,
  canSendBackward = false,
}) {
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

  function updateField(field, value) {
    onChange(selectedElement.id, { [field]: value });
  }

  return (
    <aside className="w-72 bg-white border-l border-slate-200 p-4 overflow-y-auto shrink-0 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Properties
        </h2>
        <span className="text-xs font-medium capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {selectedElement.type}
        </span>
      </div>

      {/* Position */}
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-600">Position</h3>
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="X"
            value={selectedElement.x}
            onChange={(val) => updateField('x', val)}
          />
          <NumberField
            label="Y"
            value={selectedElement.y}
            onChange={(val) => updateField('y', val)}
          />
        </div>
      </section>

      {/* Dimensions / Type-specific sizing */}
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-600">Dimensions</h3>

        {selectedElement.type === 'rect' && (
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label="W"
              value={selectedElement.width}
              min={1}
              onChange={(val) => updateField('width', val)}
            />
            <NumberField
              label="H"
              value={selectedElement.height}
              min={1}
              onChange={(val) => updateField('height', val)}
            />
          </div>
        )}

        {selectedElement.type === 'circle' && (
          <NumberField
            label="Radius"
            value={selectedElement.radius}
            min={1}
            onChange={(val) => updateField('radius', val)}
          />
        )}

        {selectedElement.type === 'text' && (
          <div className="grid grid-cols-2 gap-2">
            <NumberField
              label="W"
              value={selectedElement.width || 200}
              min={20}
              onChange={(val) => updateField('width', val)}
            />
            <NumberField
              label="Size"
              value={selectedElement.fontSize || 24}
              min={8}
              max={200}
              onChange={(val) => updateField('fontSize', val)}
            />
          </div>
        )}
      </section>

      {/* Rotation */}
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-600">Transform</h3>
        <NumberField
          label="Rotation °"
          value={selectedElement.rotation || 0}
          onChange={(val) => updateField('rotation', val)}
        />
      </section>

      {/* Layer Ordering */}
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-600">Layer Order</h3>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onBringForward}
            disabled={!canBringForward}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            Forward
          </button>
          <button
            type="button"
            onClick={onSendBackward}
            disabled={!canSendBackward}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            Backward
          </button>
        </div>
      </section>

      {/* Fill Color */}
      <section className="space-y-2">
        <h3 className="text-xs font-medium text-slate-600">Fill Color</h3>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={selectedElement.fill || '#2563eb'}
            onChange={(e) => updateField('fill', e.target.value)}
            aria-label="Fill color picker"
            className="w-9 h-8 p-0.5 rounded border border-slate-200 bg-white cursor-pointer"
          />
          <input
            type="text"
            value={selectedElement.fill || '#2563eb'}
            onChange={(e) => updateField('fill', e.target.value)}
            aria-label="Fill hex value"
            className="flex-1 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => updateField('fill', color)}
              title={color}
              style={{ backgroundColor: color }}
              className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                selectedElement.fill === color ? 'border-slate-900 ring-1 ring-slate-400' : 'border-slate-200'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Text Content */}
      {selectedElement.type === 'text' && (
        <section className="space-y-2">
          <h3 className="text-xs font-medium text-slate-600">Text Content</h3>
          <textarea
            rows={3}
            value={selectedElement.text ?? ''}
            onChange={(e) => updateField('text', e.target.value)}
            placeholder="Enter text..."
            className="w-full text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-md p-2.5 outline-none focus:border-blue-500 focus:bg-white resize-none"
          />
        </section>
      )}
    </aside>
  );
}

export default PropertiesPanel;
