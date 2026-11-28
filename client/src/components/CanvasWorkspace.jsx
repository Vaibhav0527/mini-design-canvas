/**
 * Central interactive workspace housing the white 2D artboard.
 * The React Konva Stage and shapes will be mounted inside this artboard in Part 5.
 */
function CanvasWorkspace({ elementsCount }) {
  return (
    <main className="flex-1 canvas-dot-grid overflow-auto flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 shadow-sm rounded-sm w-[820px] h-[520px] flex flex-col items-center justify-center text-center p-6 shrink-0">
        <p className="text-sm font-medium text-slate-700">2D Design Artboard (820 × 520)</p>
        <p className="text-xs text-slate-400 mt-1">
          React Konva interactive canvas will render here ({elementsCount} elements)
        </p>
      </div>
    </main>
  );
}

export default CanvasWorkspace;
