import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Toolbar from './components/Toolbar.jsx';
import CanvasWorkspace, { STAGE_HEIGHT, STAGE_WIDTH } from './components/CanvasWorkspace.jsx';
import PropertiesPanel from './components/PropertiesPanel.jsx';
import NewCanvasModal from './components/NewCanvasModal.jsx';
import SavedCanvasesModal from './components/SavedCanvasesModal.jsx';
import { createDefaultElement } from './utils/elementFactory.js';
import { detectShape } from './utils/detectShape.js';
import { readImageFile } from './utils/imageHelper.js';
import { useCanvasHistory } from './hooks/useCanvasHistory.js';
import {
  createCanvas,
  deleteCanvas,
  fetchCanvasById,
  fetchCanvases,
  updateCanvas,
} from './api/canvasApi.js';

function App() {
  const [canvasId, setCanvasId] = useState(null);
  const [canvasName, setCanvasName] = useState('Untitled Canvas');
  const [selectedId, setSelectedId] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // 'select' | 'pencil' | 'line'
  const [activeTool, setActiveTool] = useState('select');

  const {
    elements,
    canUndo,
    canRedo,
    commitElements,
    undo,
    redo,
    resetHistory,
  } = useCanvasHistory([]);

  // Modal & API states
  const [isSaving, setIsSaving] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newModalError, setNewModalError] = useState('');
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [savedCanvases, setSavedCanvases] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState('');

  const [statusMessage, setStatusMessage] = useState(null);

  const stageRef = useRef(null);
  const selectedIndex = elements.findIndex((item) => item.id === selectedId);
  const selectedElement = selectedIndex >= 0 ? elements[selectedIndex] : null;

  function showStatus(text, type = 'success') {
    setStatusMessage({ text, type });
  }

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  function handleNameChange(nextName) {
    setCanvasName(nextName);
    setHasUnsavedChanges(true);
  }

  function handleSelectTool(tool) {
    setActiveTool(tool);
    if (tool === 'pencil' || tool === 'line') {
      setSelectedId(null);
    }
  }

  function handleAddElement(type) {
    const newElement = createDefaultElement(type, elements.length);
    commitElements((prev) => [...prev, newElement]);
    setSelectedId(newElement.id);
    setHasUnsavedChanges(true);
  }

  async function handleImportImage(file) {
    try {
      const { src, width, height } = await readImageFile(file);
      const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const offset = (elements.length % 6) * 16;
      const x = Math.max(20, Math.round((STAGE_WIDTH - width) / 2) + offset);
      const y = Math.max(20, Math.round((STAGE_HEIGHT - height) / 2) + offset);

      const newImage = {
        id,
        type: 'image',
        x,
        y,
        width,
        height,
        src,
        rotation: 0,
        cornerRadius: 0,
        stroke: '',
        strokeWidth: 0,
        opacity: 1,
      };

      commitElements((prev) => [...prev, newImage]);
      setSelectedId(newImage.id);
      setActiveTool('select');
      setHasUnsavedChanges(true);
      showStatus('Image added to canvas');
    } catch (err) {
      showStatus(err.message || 'Could not import image', 'error');
    }
  }

  function handleUpdateElement(id, updates) {
    commitElements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    setHasUnsavedChanges(true);
  }

  function handleDeleteSelected() {
    if (!selectedId) return;
    commitElements((prev) => prev.filter((item) => item.id !== selectedId));
    setSelectedId(null);
    setHasUnsavedChanges(true);
  }

  function handleBringForward() {
    if (selectedIndex < 0 || selectedIndex >= elements.length - 1) return;
    commitElements((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(selectedIndex, 1);
      copy.splice(selectedIndex + 1, 0, item);
      return copy;
    });
    setHasUnsavedChanges(true);
  }

  function handleSendBackward() {
    if (selectedIndex <= 0) return;
    commitElements((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(selectedIndex, 1);
      copy.splice(selectedIndex - 1, 0, item);
      return copy;
    });
    setHasUnsavedChanges(true);
  }

  function handleFinishDraw({ points, originX, originY }) {
    const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fillColors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    const fill = fillColors[elements.length % fillColors.length];

    if (activeTool === 'line') {
      const newEl = {
        id,
        type: 'line',
        x: originX,
        y: originY,
        points,
        stroke: '#0f172a',
        strokeWidth: 2,
        fill: '',
        rotation: 0,
        opacity: 1,
      };
      commitElements((prev) => [...prev, newEl]);
      setSelectedId(newEl.id);
      setHasUnsavedChanges(true);
      return;
    }

    const absPoints = points.map((v, i) => (i % 2 === 0 ? v + originX : v + originY));
    const detected = detectShape(absPoints);

    if (detected) {
      let newEl;
      if (detected.type === 'circle') {
        newEl = {
          id,
          type: 'circle',
          x: detected.x,
          y: detected.y,
          radius: detected.radius,
          fill,
          stroke: '',
          strokeWidth: 0,
          rotation: 0,
          opacity: 1,
          cornerRadius: 0,
        };
      } else {
        newEl = {
          id,
          type: detected.type,
          x: detected.x,
          y: detected.y,
          width: detected.width,
          height: detected.height,
          fill,
          stroke: '',
          strokeWidth: 0,
          rotation: 0,
          opacity: 1,
          cornerRadius: 0,
        };
      }
      commitElements((prev) => [...prev, newEl]);
      setSelectedId(newEl.id);
      showStatus(`${detected.type.charAt(0).toUpperCase() + detected.type.slice(1)} detected & converted`);
    } else {
      const newEl = {
        id,
        type: 'pencil',
        x: originX,
        y: originY,
        points,
        stroke: '#0f172a',
        strokeWidth: 2,
        fill: '',
        rotation: 0,
        opacity: 1,
      };
      commitElements((prev) => [...prev, newEl]);
      setSelectedId(newEl.id);
    }

    setHasUnsavedChanges(true);
  }

  function handleExportPng() {
    const stage = stageRef.current;
    if (!stage) return;
    const previousSelected = selectedId;
    setSelectedId(null);
    requestAnimationFrame(() => {
      const dataUrl = stage.toDataURL({ pixelRatio: 2 });
      const link = document.createElement('a');
      const safeName = (canvasName.trim() || 'canvas').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      link.download = `${safeName}.png`;
      link.href = dataUrl;
      link.click();
      setSelectedId(previousSelected);
      showStatus('Exported canvas as PNG');
    });
  }

  const importImageRef = useRef(handleImportImage);
  importImageRef.current = handleImportImage;

  // Clipboard image paste (Ctrl+V)
  useEffect(() => {
    function handlePaste(e) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            importImageRef.current(file);
            break;
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e) {
      const tagName = e.target.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;

      if (!e.ctrlKey && !e.metaKey) {
        if (e.key.toLowerCase() === 'v') { handleSelectTool('select'); return; }
        if (e.key.toLowerCase() === 'p') { handleSelectTool('pencil'); return; }
        if (e.key.toLowerCase() === 'l') { handleSelectTool('line'); return; }
        if (e.key === 'Escape') { handleSelectTool('select'); return; }
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        commitElements((prev) => prev.filter((item) => item.id !== selectedId));
        setSelectedId(null);
        setHasUnsavedChanges(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, undo, redo, commitElements]);

  function formatApiError(err) {
    if (err.message === 'Failed to fetch') {
      return 'Cannot reach backend server (http://localhost:5000). Start server with "cd server && npm run dev".';
    }
    return err.message;
  }

  async function loadSavedCanvases() {
    setIsLoadingList(true);
    setListError('');
    try {
      const list = await fetchCanvases();
      setSavedCanvases(list);
    } catch (err) {
      setListError(formatApiError(err));
    } finally {
      setIsLoadingList(false);
    }
  }

  function handleOpenSavedList() {
    setIsListModalOpen(true);
    loadSavedCanvases();
  }

  async function handleSaveCanvas() {
    const trimmedName = canvasName.trim() || 'Untitled Canvas';
    setIsSaving(true);
    try {
      const saved = canvasId
        ? await updateCanvas(canvasId, { name: trimmedName, elements })
        : await createCanvas({ name: trimmedName, elements });
      setCanvasId(saved._id);
      setCanvasName(saved.name);
      resetHistory(saved.elements || []);
      setHasUnsavedChanges(false);
      showStatus(`Saved "${saved.name}" to MongoDB`);
    } catch (err) {
      showStatus(formatApiError(err), 'error');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCreateNewCanvas(name, onSuccess) {
    setIsSaving(true);
    setNewModalError('');
    try {
      const created = await createCanvas({ name, elements: [] });
      setCanvasId(created._id);
      setCanvasName(created.name);
      resetHistory([]);
      setSelectedId(null);
      setHasUnsavedChanges(false);
      setIsNewModalOpen(false);
      onSuccess();
      showStatus(`Created "${created.name}"`);
    } catch (err) {
      // Fall back to opening a clean local canvas so design work is never blocked
      setCanvasId(null);
      setCanvasName(name);
      resetHistory([]);
      setSelectedId(null);
      setHasUnsavedChanges(true);
      setIsNewModalOpen(false);
      onSuccess();
      showStatus(`Created "${name}" locally (${formatApiError(err)})`, 'error');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOpenCanvas(id) {
    setIsLoadingList(true);
    setListError('');
    try {
      const loaded = await fetchCanvasById(id);
      setCanvasId(loaded._id);
      setCanvasName(loaded.name);
      resetHistory(loaded.elements || []);
      setSelectedId(null);
      setHasUnsavedChanges(false);
      setIsListModalOpen(false);
      showStatus(`Opened "${loaded.name}"`);
    } catch (err) {
      setListError(formatApiError(err));
    } finally {
      setIsLoadingList(false);
    }
  }

  async function handleDeleteCanvas(id) {
    try {
      await deleteCanvas(id);
      setSavedCanvases((prev) => prev.filter((item) => item._id !== id));
      if (canvasId === id) {
        setCanvasId(null);
        setCanvasName('Untitled Canvas');
        resetHistory([]);
        setSelectedId(null);
        setHasUnsavedChanges(false);
      }
      showStatus('Canvas deleted');
    } catch (err) {
      setListError(formatApiError(err));
    }
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 text-slate-900">
      <Header
        canvasName={canvasName}
        onCanvasNameChange={handleNameChange}
        onNewCanvas={() => {
          setNewModalError('');
          setIsNewModalOpen(true);
        }}
        onSaveCanvas={handleSaveCanvas}
        onToggleSavedList={handleOpenSavedList}
        onExportPng={handleExportPng}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <Toolbar
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          onAddElement={handleAddElement}
          onImportImage={handleImportImage}
          onDeleteSelected={handleDeleteSelected}
          hasSelection={Boolean(selectedElement)}
        />

        <CanvasWorkspace
          elements={elements}
          selectedId={selectedId}
          onSelectElement={setSelectedId}
          onUpdateElement={handleUpdateElement}
          onFinishDraw={handleFinishDraw}
          onImportImage={handleImportImage}
          activeTool={activeTool}
          stageRef={stageRef}
        />

        <PropertiesPanel
          selectedElement={selectedElement}
          onChange={handleUpdateElement}
          onBringForward={handleBringForward}
          onSendBackward={handleSendBackward}
          canBringForward={selectedIndex >= 0 && selectedIndex < elements.length - 1}
          canSendBackward={selectedIndex > 0}
        />

        {statusMessage && (
          <div
            className={`fixed bottom-4 right-4 z-[60] max-w-sm px-3.5 py-2 rounded-md border shadow-sm text-xs font-medium ${
              statusMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </div>

      <NewCanvasModal
        isOpen={isNewModalOpen}
        isSubmitting={isSaving}
        error={newModalError}
        onClose={() => setIsNewModalOpen(false)}
        onCreate={handleCreateNewCanvas}
      />

      <SavedCanvasesModal
        isOpen={isListModalOpen}
        canvases={savedCanvases}
        activeCanvasId={canvasId}
        isLoading={isLoadingList}
        error={listError}
        onClose={() => setIsListModalOpen(false)}
        onRefresh={loadSavedCanvases}
        onOpenCanvas={handleOpenCanvas}
        onDeleteCanvas={handleDeleteCanvas}
      />
    </div>
  );
}

export default App;
