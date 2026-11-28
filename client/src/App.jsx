import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Toolbar from './components/Toolbar.jsx';
import CanvasWorkspace from './components/CanvasWorkspace.jsx';
import PropertiesPanel from './components/PropertiesPanel.jsx';
import NewCanvasModal from './components/NewCanvasModal.jsx';
import SavedCanvasesModal from './components/SavedCanvasesModal.jsx';
import { createDefaultElement } from './utils/elementFactory.js';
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

  const {
    elements,
    canUndo,
    canRedo,
    commitElements,
    undo,
    redo,
    resetHistory,
  } = useCanvasHistory([]);

  // Save & list modal states
  const [isSaving, setIsSaving] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [savedCanvases, setSavedCanvases] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState('');

  // Status notification banner
  const [statusMessage, setStatusMessage] = useState(null);

  const stageRef = useRef(null);
  const selectedIndex = elements.findIndex((item) => item.id === selectedId);
  const selectedElement = selectedIndex >= 0 ? elements[selectedIndex] : null;

  function showStatus(text, type = 'success') {
    setStatusMessage({ text, type });
  }

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  function handleNameChange(nextName) {
    setCanvasName(nextName);
    setHasUnsavedChanges(true);
  }

  function handleAddElement(type) {
    const newElement = createDefaultElement(type, elements.length);
    commitElements((prev) => [...prev, newElement]);
    setSelectedId(newElement.id);
    setHasUnsavedChanges(true);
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

  function handleExportPng() {
    const stage = stageRef.current;
    if (!stage) return;

    const previousSelected = selectedId;
    setSelectedId(null);

    // Wait one animation frame so selection box is hidden before exporting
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

  // Keyboard shortcuts: Delete/Backspace, Undo (Ctrl+Z), Redo (Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    function handleKeyDown(e) {
      const tagName = e.target.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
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

  async function loadSavedCanvases() {
    setIsLoadingList(true);
    setListError('');
    try {
      const list = await fetchCanvases();
      setSavedCanvases(list);
    } catch (err) {
      setListError(err.message);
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
      showStatus(`Saved "${saved.name}"`);
    } catch (err) {
      showStatus(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCreateNewCanvas(name, onSuccess) {
    setIsSaving(true);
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
      showStatus(err.message, 'error');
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
      setListError(err.message);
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
      setListError(err.message);
    }
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 text-slate-900">
      <Header
        canvasName={canvasName}
        onCanvasNameChange={handleNameChange}
        onNewCanvas={() => setIsNewModalOpen(true)}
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
            className={`fixed bottom-4 right-4 z-40 px-3.5 py-2 rounded-md border shadow-sm text-xs font-medium ${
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
