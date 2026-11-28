import { useEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Transformer } from 'react-konva';
import { Minus, Plus } from 'lucide-react';
import CanvasShape from './CanvasShape.jsx';

export const STAGE_WIDTH = 820;
export const STAGE_HEIGHT = 520;

/**
 * Central React Konva canvas artboard supporting selection, drag, resize, rotate, and zoom.
 */
function CanvasWorkspace({
  elements,
  selectedId,
  onSelectElement,
  onUpdateElement,
  stageRef,
}) {
  const [zoom, setZoom] = useState(1);
  const transformerRef = useRef(null);
  const shapeRefs = useRef({});

  function registerShapeRef(id, node) {
    if (node) {
      shapeRefs.current[id] = node;
    } else {
      delete shapeRefs.current[id];
    }
  }

  useEffect(() => {
    const transformer = transformerRef.current;
    if (!transformer) return;

    const selectedNode = selectedId ? shapeRefs.current[selectedId] : null;
    if (selectedNode) {
      transformer.nodes([selectedNode]);
    } else {
      transformer.nodes([]);
    }
    transformer.getLayer()?.batchDraw();
  }, [selectedId, elements]);

  function handleStageMouseDown(e) {
    const clickedOnEmpty =
      e.target === e.target.getStage() || e.target.name() === 'artboard-bg';

    if (clickedOnEmpty) {
      onSelectElement(null);
    }
  }

  function handleZoomOut() {
    setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))));
  }

  function handleZoomIn() {
    setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))));
  }

  return (
    <main className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6 relative">
      <div
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        className="bg-white border border-slate-200 shadow-sm rounded-sm shrink-0 transition-transform duration-150"
      >
        <Stage
          ref={stageRef}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          onMouseDown={handleStageMouseDown}
          onTouchStart={handleStageMouseDown}
        >
          <Layer>
            {/* White artboard background so PNG exports and empty clicks work reliably */}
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
              anchorSize={8}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 10 || newBox.height < 10) {
                  return oldBox;
                }
                return newBox;
              }}
            />
          </Layer>
        </Stage>
      </div>

      {/* Subtle bottom-left zoom control pill */}
      <div className="fixed bottom-4 left-20 z-30 inline-flex items-center bg-white border border-slate-200 rounded-md shadow-sm text-xs font-medium text-slate-700">
        <button
          type="button"
          onClick={handleZoomOut}
          title="Zoom out"
          className="p-1.5 hover:bg-slate-50 border-r border-slate-200"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          title="Reset zoom to 100%"
          className="px-2.5 py-1 tabular-nums hover:bg-slate-50"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={handleZoomIn}
          title="Zoom in"
          className="p-1.5 hover:bg-slate-50 border-l border-slate-200"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </main>
  );
}

export default CanvasWorkspace;
