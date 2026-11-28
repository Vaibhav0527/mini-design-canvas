import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Toolbar from './components/Toolbar.jsx';
import CanvasWorkspace from './components/CanvasWorkspace.jsx';
import PropertiesPanel from './components/PropertiesPanel.jsx';
import { createDefaultElement } from './utils/elementFactory.js';

function App() {
  const [canvasName, setCanvasName] = useState('Untitled Canvas');
  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const stageRef = useRef(null);

  const selectedElement = elements.find((item) => item.id === selectedId) || null;

  function handleAddElement(type) {
    const newElement = createDefaultElement(type, elements.length);
    setElements((prev) => [...prev, newElement]);
    setSelectedId(newElement.id);
  }

  function handleUpdateElement(id, updates) {
    setElements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  }

  function handleDeleteSelected() {
    if (!selectedId) return;
    setElements((prev) => prev.filter((item) => item.id !== selectedId));
    setSelectedId(null);
  }

  // Allow Delete / Backspace key to remove the selected shape when not typing in inputs
  useEffect(() => {
    function handleKeyDown(e) {
      const tagName = e.target.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        setElements((prev) => prev.filter((item) => item.id !== selectedId));
        setSelectedId(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 text-slate-900">
      <Header
        canvasName={canvasName}
        onCanvasNameChange={setCanvasName}
        onNewCanvas={() => {}}
        onSaveCanvas={() => {}}
        onToggleSavedList={() => {}}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Toolbar
          onAddElement={handleAddElement}
          onDeleteSelected={handleDeleteSelected}
          hasSelection={Boolean(selectedElement)}
        />

        <CanvasWorkspace
          elements={elements}
          selectedId={selectedId}
          onSelectElement={setSelectedId}
          onUpdateElement={handleUpdateElement}
          stageRef={stageRef}
        />

        <PropertiesPanel selectedElement={selectedElement} />
      </div>
    </div>
  );
}

export default App;
