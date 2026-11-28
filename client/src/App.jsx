import { useState } from 'react';
import Header from './components/Header.jsx';
import Toolbar from './components/Toolbar.jsx';
import CanvasWorkspace from './components/CanvasWorkspace.jsx';
import PropertiesPanel from './components/PropertiesPanel.jsx';

function App() {
  const [canvasName, setCanvasName] = useState('Untitled Canvas');
  const [elements] = useState([]);
  const [selectedId] = useState(null);

  const selectedElement = elements.find((item) => item.id === selectedId) || null;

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
          onAddElement={() => {}}
          onDeleteSelected={() => {}}
          hasSelection={Boolean(selectedElement)}
        />

        <CanvasWorkspace elementsCount={elements.length} />

        <PropertiesPanel selectedElement={selectedElement} />
      </div>
    </div>
  );
}

export default App;
