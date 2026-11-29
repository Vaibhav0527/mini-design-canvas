import { useLayoutEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Line, Transformer } from 'react-konva';
import { Minus, Plus } from 'lucide-react';
import CanvasShape from './CanvasShape.jsx';

export const STAGE_WIDTH = 820;
export const STAGE_HEIGHT = 520;

const TOOL_CURSOR = {
  select: 'default',
  pencil: 'crosshair',
  line: 'crosshair',
};

/**
 * Central React Konva artboard supporting selection, drag, resize, rotate, zoom,
 * freehand drawing, and drag-and-drop image import.
 */
function CanvasWorkspace({
  elements,
  selectedId,
  onSelectElement,
  onUpdateElement,
  onFinishDraw,
  onImportImage,
  activeTool,
  stageRef,
}) {
  const [zoom, setZoom] = useState(1);
  const [isDragOver, setIsDragOver] = useState(false);

  const transformerRef = useRef(null);
  const shapeRefs = useRef({});

  function registerShapeRef(id, node) {
    if (node) shapeRefs.current[id] = node;
    else delete shapeRefs.current[id];
  }

  useLayoutEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    const node = selectedId ? shapeRefs.current[selectedId] : null;
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, elements]);

  // Drawing state (pencil / line)
  const isDrawingRef = useRef(false);
  const drawPointsRef = useRef([]);
  const [previewPoints, setPreviewPoints] = useState(null);

  // Konva's getPointerPosition() already accounts for CSS scale transforms
  function getStagePos() {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const pos = stage.getPointerPosition();
    if (!pos) return { x: 0, y: 0 };
    return { x: Math.round(pos.x), y: Math.round(pos.y) };
  }

  function handleMouseDown(e) {
    const isDrawTool = activeTool === 'pencil' || activeTool === 'line';

    if (!isDrawTool) {
      const clickedEmpty =
        e.target === e.target.getStage() || e.target.name() === 'artboard-bg';
      if (clickedEmpty) onSelectElement(null);
      return;
    }

    const { x, y } = getStagePos();
    isDrawingRef.current = true;
    drawPointsRef.current = [x, y];
    setPreviewPoints([x, y, x, y]);
  }

  function handleMouseMove() {
    if (!isDrawingRef.current) return;
    const { x, y } = getStagePos();

    if (activeTool === 'pencil') {
      drawPointsRef.current = [...drawPointsRef.current, x, y];
      setPreviewPoints([...drawPointsRef.current]);
    } else if (activeTool === 'line') {
      const [sx, sy] = drawPointsRef.current;
      setPreviewPoints([sx, sy, x, y]);
    }
  }

  function handleMouseUp() {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    setPreviewPoints(null);

    const pts =
      activeTool === 'line'
        ? previewPoints || drawPointsRef.current
        : drawPointsRef.current;

    if (pts && pts.length >= 4) {
      const ox = pts[0];
      const oy = pts[1];
      const relPts = pts.map((v, i) => Math.round(i % 2 === 0 ? v - ox : v - oy));

      onFinishDraw({
        points: relPts,
        originX: ox,
        originY: oy,
      });
    }
    drawPointsRef.current = [];
  }

  function handleDragOver(e) {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      setIsDragOver(true);
    }
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImportImage(file);
    }
  }

  const cursor = TOOL_CURSOR[activeTool] || 'default';

  return (
    <main
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6 relative"
      style={{ cursor }}
    >
      <div
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        className={`bg-white border shadow-sm rounded-sm shrink-0 transition-all duration-150 ${
          isDragOver ? 'border-blue-500 ring-2 ring-blue-300' : 'border-slate-200'
        }`}
      >
        <Stage
          ref={stageRef}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchMove={handleMouseMove}
          onTouchEnd={handleMouseUp}
        >
          <Layer>
            <Rect
              name="artboard-bg"
              x={0}
              y={0}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              fill="#ffffff"
            />

            {elements.map((element) => (
              <CanvasShape
                key={element.id}
                element={element}
                onSelect={onSelectElement}
                onChange={onUpdateElement}
                registerRef={registerShapeRef}
              />
            ))}

            <Transformer
              ref={transformerRef}
              rotateEnabled={true}
              borderStroke="#2563eb"
              anchorStroke="#2563eb"
              anchorFill="#ffffff"
              anchorSize={9}
              anchorCornerRadius={2}
              padding={2}
              keepRatio={false}
              enabledAnchors={[
                'top-left',
                'top-center',
                'top-right',
                'middle-right',
                'middle-left',
                'bottom-left',
                'bottom-center',
                'bottom-right',
              ]}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 10 || newBox.height < 10) return oldBox;
                return newBox;
              }}
            />
          </Layer>

          <Layer listening={false}>
            {previewPoints && (
              <Line
                points={previewPoints}
                stroke="#2563eb"
                strokeWidth={2}
                tension={activeTool === 'pencil' ? 0.4 : 0}
                lineCap="round"
                lineJoin="round"
                dash={activeTool === 'line' ? [6, 4] : undefined}
              />
            )}
          </Layer>
        </Stage>
      </div>

      {/* Zoom control pill */}
      <div className="fixed bottom-4 left-20 z-30 inline-flex items-center bg-white border border-slate-200 rounded-md shadow-sm text-xs font-medium text-slate-700">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
          title="Zoom out"
          className="p-1.5 hover:bg-slate-50 border-r border-slate-200"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          title="Reset to 100%"
          className="px-2.5 py-1 tabular-nums hover:bg-slate-50"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          title="Zoom in"
          className="p-1.5 hover:bg-slate-50 border-l border-slate-200"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Active tool hint */}
      {(activeTool === 'pencil' || activeTool === 'line') && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 bg-slate-900/85 text-white text-xs rounded-full font-medium pointer-events-none select-none">
          {activeTool === 'pencil'
            ? 'Pencil mode — draw freely; closed shapes auto-detect'
            : 'Line mode — click & drag to draw a straight line'}
        </div>
      )}
    </main>
  );
}

export default CanvasWorkspace;
