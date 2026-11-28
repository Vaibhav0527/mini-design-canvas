import { useEffect, useRef } from 'react';
import { Stage, Layer, Rect, Transformer } from 'react-konva';
import CanvasShape from './CanvasShape.jsx';

export const STAGE_WIDTH = 820;
export const STAGE_HEIGHT = 520;

/**
 * Central React Konva canvas artboard supporting selection, drag, resize, and rotate.
 */
function CanvasWorkspace({
  elements,
  selectedId,
  onSelectElement,
  onUpdateElement,
  stageRef,
}) {
  const transformerRef = useRef(null);
  const shapeRefs = useRef({});

  // Register or remove Konva node refs for each rendered element
  function registerShapeRef(id, node) {
    if (node) {
      shapeRefs.current[id] = node;
    } else {
      delete shapeRefs.current[id];
    }
  }

  // Attach Konva Transformer to whichever element is currently selected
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

  // Clicking on the empty stage or white artboard background clears selection
  function handleStageMouseDown(e) {
    const clickedOnEmpty =
      e.target === e.target.getStage() || e.target.name() === 'artboard-bg';

    if (clickedOnEmpty) {
      onSelectElement(null);
    }
  }

  return (
    <main className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 shadow-sm rounded-sm shrink-0">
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
    </main>
  );
}

export default CanvasWorkspace;
