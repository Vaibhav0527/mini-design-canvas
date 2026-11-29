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
  getLocalCanvases,
  saveLocalCanvas,
  deleteLocalCanvas,
  getLocalCanvasById,
} from './utils/localCanvasService.js';
import {
  createCanvas,
  deleteCanvas,
  fetchCanvasById,
  fetchCanvases,
  updateCanvas,
} from './api/canvasApi.js';

function App({ account, onAccountChange, onOpenAdmin, editorActive }) {
  const [canvasId, setCanvasId] = useState(null);
  const [canvasName, setCanvasName] = useState('Untitled Canvas');
  const [selectedIds, setSelectedIds] = useState([]);
  const selectedId = selectedIds[0] || null;
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // 'select' | 'pencil' | 'line' | 'rect' | 'circle' | 'triangle' | 'star' | 'bucket'
  const [activeTool, setActiveTool] = useState('select');
  const [shapeStyle, setShapeStyle] = useState('solid'); // 'solid' | 'hollow'
  const [bucketColor, setBucketColor] = useState('#3b82f6');

  // Pencil / Brush options
  const [pencilBrush, setPencilBrush] = useState('normal');
  const [pencilWidth, setPencilWidth] = useState(3);
  const [pencilColor, setPencilColor] = useState('#0f172a');

  function setSelectedId(id) {
    setSelectedIds(id ? [id] : []);
  }

  function handleSelectMultiple(ids) {
    setSelectedIds(ids || []);
  }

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

  // Restore last saved design from localStorage on initial load
  useEffect(() => {
    try {
      const cached = localStorage.getItem('mini_canvas_last_design');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.elements) && parsed.elements.length > 0) {
          if (parsed.id) setCanvasId(parsed.id);
          if (parsed.name) setCanvasName(parsed.name);
          resetHistory(parsed.elements);
        }
      }
    } catch {
      // Ignore parse errors
    }
  }, [resetHistory]);

  // Keep localStorage backup in sync with current elements
  useEffect(() => {
    if (elements.length > 0) {
      try {
        localStorage.setItem(
          'mini_canvas_last_design',
          JSON.stringify({
            id: canvasId,
            name: canvasName,
            elements,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore quota errors
      }
    }
  }, [elements, canvasId, canvasName]);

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
    if (tool !== 'select') {
      setSelectedIds([]);
    }
  }

  function handleAddElement(type) {
    const isHollow = shapeStyle === 'hollow';
    const newElement = createDefaultElement(type, elements.length, isHollow);
    commitElements((prev) => [...prev, newElement]);
    setSelectedIds([newElement.id]);
    setHasUnsavedChanges(true);
  }

  function handleFinishCreateElement(newEl) {
    commitElements((prev) => [...prev, newEl]);
    setSelectedIds([newEl.id]);
    setActiveTool('select');
    setHasUnsavedChanges(true);
    showStatus(`Created ${newEl.type}`);
  }

  function handleFillShape(id, color = bucketColor) {
    const target = elements.find((el) => el.id === id);
    if (!target || target.type === 'image') return;

    commitElements((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          fill: color,
        };
      })
    );
    setSelectedIds([id]);
    setHasUnsavedChanges(true);
    showStatus(`Filled ${target.type} with color`);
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
      setSelectedIds([newImage.id]);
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

  function handleUpdateMultipleElements(updatesMap) {
    commitElements((prev) =>
      prev.map((item) => (updatesMap[item.id] ? { ...item, ...updatesMap[item.id] } : item))
    );
    setHasUnsavedChanges(true);
  }

  function handleDeleteSelected() {
    if (selectedIds.length === 0) return;
    commitElements((prev) => prev.filter((item) => !selectedIds.includes(item.id)));
    setSelectedIds([]);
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

  function handleFinishDraw({
    points,
    originX,
    originY,
    strokeType = 'normal',
    stroke = pencilColor,
    strokeWidth = pencilWidth,
  }) {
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
        stroke: stroke || '#0f172a',
        strokeWidth: strokeWidth || 2,
        fill: '',
        rotation: 0,
        opacity: 1,
      };
      commitElements((prev) => [...prev, newEl]);
      setSelectedIds([newEl.id]);
      setHasUnsavedChanges(true);
      return;
    }

    const absPoints = points.map((v, i) => (i % 2 === 0 ? v + originX : v + originY));
    const detected = strokeType === 'normal' ? detectShape(absPoints) : null;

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
      setSelectedIds([newEl.id]);
      showStatus(`${detected.type.charAt(0).toUpperCase() + detected.type.slice(1)} detected & converted`);
    } else {
      const newEl = {
        id,
        type: 'pencil',
        x: originX,
        y: originY,
        points,
        strokeType,
        stroke: stroke || '#0f172a',
        strokeWidth: strokeWidth || 3,
        fill: '',
        rotation: 0,
        opacity: 1,
      };
      commitElements((prev) => [...prev, newEl]);
      setSelectedIds([newEl.id]);
    }

    setHasUnsavedChanges(true);
  }

  function handleExportPng() {
    const stage = stageRef.current;
    if (!stage) return;

    try {
      const tr = stage.findOne('Transformer');
      const wasVisible = tr ? tr.visible() : false;
      if (tr) {
        tr.visible(false);
      }

      // Temporarily reset stage scale so export is always clean 1:1 full artboard
      const currentScaleX = stage.scaleX();
      const currentScaleY = stage.scaleY();
      const currentWidth = stage.width();
      const currentHeight = stage.height();

      stage.scaleX(1);
      stage.scaleY(1);
      stage.width(STAGE_WIDTH);
      stage.height(STAGE_HEIGHT);
      stage.draw();

      const dataUrl = stage.toDataURL({ pixelRatio: 2 });

      // Restore stage scale and zoom
      stage.scaleX(currentScaleX);
      stage.scaleY(currentScaleY);
      stage.width(currentWidth);
      stage.height(currentHeight);
      if (tr && wasVisible) {
        tr.visible(true);
      }
      stage.draw();

      const link = document.createElement('a');
      const safeName = (canvasName.trim() || 'canvas').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      link.download = `${safeName}.png`;
      link.href = dataUrl;
      link.click();
      showStatus('Exported canvas as PNG');
    } catch (err) {
      showStatus('Could not export PNG: ' + err.message, 'error');
    }
  }

  const importImageRef = useRef(handleImportImage);
  importImageRef.current = handleImportImage;

  // Clipboard image paste (Ctrl+V)
  useEffect(() => {
    if (!editorActive) return;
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
  }, [editorActive]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!editorActive) return;
    function handleKeyDown(e) {
      const tagName = e.target.tagName;
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return;

      if (!e.ctrlKey && !e.metaKey) {
        if (e.key.toLowerCase() === 'v') { handleSelectTool('select'); return; }
        if (e.key.toLowerCase() === 'p') { handleSelectTool('pencil'); return; }
        if (e.key.toLowerCase() === 'l') { handleSelectTool('line'); return; }
        if (e.key.toLowerCase() === 'b') { handleSelectTool('bucket'); return; }
        if (e.key === 'Escape') {
          handleSelectTool('select');
          setSelectedIds([]);
          return;
        }

        // Nudge selected elements with Arrow keys (Shift for 10px, default 1px)
        if (selectedIds.length > 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          commitElements((prev) =>
            prev.map((item) => (selectedIds.includes(item.id) ? { ...item, x: item.x + dx, y: item.y + dy } : item))
          );
          setHasUnsavedChanges(true);
          return;
        }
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
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        commitElements((prev) => prev.filter((item) => !selectedIds.includes(item.id)));
        setSelectedIds([]);
        setHasUnsavedChanges(true);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editorActive, selectedIds, undo, redo, commitElements]);

  function formatApiError(err) {
    if (err.message === 'Failed to fetch') {
      return 'Cannot reach backend server (http://localhost:5000). Start server with "cd server && npm run dev".';
    }
    return err.message;
  }

  async function loadSavedCanvases() {
    setIsLoadingList(true);
    setListError('');

    // Load local canvases first so user always sees their work even if offline or Atlas is blocked
    const localList = getLocalCanvases();
    setSavedCanvases(localList);

    try {
      const cloudList = await fetchCanvases();
      // Combine cloud + local canvases, deduplicating by ID
      const cloudIds = new Set(cloudList.map((c) => c._id));
      const localOnly = localList.filter((c) => !cloudIds.has(c._id));
      setSavedCanvases([...cloudList, ...localOnly]);
    } catch (err) {
      setListError(formatApiError(err));
      // Local canvases remain displayed so the user can continue working seamlessly!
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

    // 1. Save to local storage first (instant & fail-safe)
    const localDoc = saveLocalCanvas({
      _id: canvasId,
      name: trimmedName,
      elements,
    });
    if (!canvasId) {
      setCanvasId(localDoc._id);
    }

    // 2. Try saving to MongoDB Cloud
    try {
      const isCloudId = canvasId && !canvasId.startsWith('local_');
      const saved = isCloudId
        ? await updateCanvas(canvasId, { name: trimmedName, elements })
        : await createCanvas({ name: trimmedName, elements });

      setCanvasId(saved._id);
      setCanvasName(saved.name);

      // Keep local copy synced with cloud ID
      saveLocalCanvas({
        _id: saved._id,
        name: saved.name,
        elements: saved.elements,
      });

      if (Array.isArray(saved.elements) && saved.elements.length > 0) {
        resetHistory(saved.elements);
      } else {
        resetHistory(elements);
      }
      setHasUnsavedChanges(false);
      showStatus(`Saved "${saved.name}" successfully!`);
    } catch (err) {
      // Local save already succeeded! Do not block the user.
      setHasUnsavedChanges(false);
      const isAtlasBlock =
        err.message.includes('SSL alert number 80') ||
        err.message.includes('whitelist') ||
        err.message.includes('SSL') ||
        err.message.includes('tlsv1 alert internal error');

      if (isAtlasBlock) {
        showStatus(`Saved locally! (MongoDB Atlas IP access blocked)`, 'warning');
      } else {
        showStatus(`Saved locally! (${formatApiError(err)})`, 'warning');
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCreateNewCanvas(name, onSuccess) {
    setIsSaving(true);
    setNewModalError('');

    // Create locally first
    const localDoc = saveLocalCanvas({ name, elements: [] });

    try {
      const created = await createCanvas({ name, elements: [] });
      setCanvasId(created._id);
      setCanvasName(created.name);
      saveLocalCanvas({ _id: created._id, name: created.name, elements: [] });
      resetHistory([]);
      setSelectedId(null);
      setHasUnsavedChanges(false);
      setIsNewModalOpen(false);
      onSuccess();
      showStatus(`Created "${created.name}"`);
    } catch (err) {
      // Fall back to local canvas
      setCanvasId(localDoc._id);
      setCanvasName(name);
      resetHistory([]);
      setSelectedId(null);
      setHasUnsavedChanges(false);
      setIsNewModalOpen(false);
      onSuccess();
      showStatus(`Created "${name}" locally`);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOpenCanvas(id) {
    setIsLoadingList(true);
    setListError('');

    // Check local storage first
    const local = getLocalCanvasById(id);
    if (local && Array.isArray(local.elements)) {
      setCanvasId(local._id);
      setCanvasName(local.name);
      resetHistory(local.elements);
      setSelectedId(null);
      setActiveTool('select');
      setHasUnsavedChanges(false);
      setIsListModalOpen(false);
      setIsLoadingList(false);
      showStatus(`Opened "${local.name}"`);
      return;
    }

    // Otherwise fetch from MongoDB
    try {
      const loaded = await fetchCanvasById(id);
      setCanvasId(loaded._id);
      setCanvasName(loaded.name);
      resetHistory(loaded.elements || []);
      // Cache locally
      saveLocalCanvas({
        _id: loaded._id,
        name: loaded.name,
        elements: loaded.elements || [],
      });
      setSelectedId(null);
      setActiveTool('select');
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
    // Delete from local storage immediately
    deleteLocalCanvas(id);
    setSavedCanvases((prev) => prev.filter((item) => (item._id || item.id) !== id));

    if (canvasId === id) {
      setCanvasId(null);
      setCanvasName('Untitled Canvas');
      resetHistory([]);
      setSelectedId(null);
      setHasUnsavedChanges(false);
    }

    // If it's a cloud canvas, try deleting from server
    if (!id.startsWith('local_')) {
      try {
        await deleteCanvas(id);
      } catch (err) {
        console.warn('Could not delete from cloud server:', err);
      }
    }

    showStatus('Canvas deleted');
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 text-slate-900">
      <Header
        account={account}
        onAccountChange={onAccountChange}
        onOpenAdmin={onOpenAdmin}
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
          hasSelection={selectedIds.length > 0}
          shapeStyle={shapeStyle}
          onToggleShapeStyle={() => setShapeStyle((s) => (s === 'solid' ? 'hollow' : 'solid'))}
          bucketColor={bucketColor}
          onChangeBucketColor={setBucketColor}
          pencilColor={pencilColor}
        />

        <CanvasWorkspace
          elements={elements}
          selectedId={selectedId}
          selectedIds={selectedIds}
          onSelectElement={setSelectedId}
          onSelectMultiple={handleSelectMultiple}
          onUpdateElement={handleUpdateElement}
          onUpdateMultipleElements={handleUpdateMultipleElements}
          onFinishDraw={handleFinishDraw}
          onFinishCreateElement={handleFinishCreateElement}
          onImportImage={handleImportImage}
          onFillShape={handleFillShape}
          activeTool={activeTool}
          stageRef={stageRef}
          shapeStyle={shapeStyle}
          bucketColor={bucketColor}
          pencilBrush={pencilBrush}
          pencilWidth={pencilWidth}
          pencilColor={pencilColor}
          onChangePencilBrush={setPencilBrush}
          onChangePencilWidth={setPencilWidth}
          onChangePencilColor={setPencilColor}
        />

        <PropertiesPanel
          selectedElement={selectedElement}
          selectedCount={selectedIds.length}
          onChange={handleUpdateElement}
          onBringForward={handleBringForward}
          onSendBackward={handleSendBackward}
          onDeleteSelected={handleDeleteSelected}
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
