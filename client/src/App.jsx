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

function draftStorageKey(accountId) {
  return `mini_canvas_last_design_${accountId || 'guest'}`;
}

function readLastDesign(accountId) {
  try {
    const draft = JSON.parse(localStorage.getItem(draftStorageKey(accountId)));
    if (Array.isArray(draft?.elements)) return draft;
  } catch {
    // Start a blank artboard when browser storage is unavailable.
  }
  return { id: null, name: 'Untitled Canvas', elements: [] };
}

function App({ account, onAccountChange, onOpenAdmin, editorActive }) {
  const accountId = account?.id;
  const [initialDesign] = useState(() => readLastDesign(accountId));
  const [canvasId, setCanvasId] = useState(initialDesign.id || null);
  const [canvasName, setCanvasName] = useState(initialDesign.name || 'Untitled Canvas');
  const [selectedIds, setSelectedIds] = useState([]);
  const selectedId = selectedIds[0] || null;
  const [savedDesign, setSavedDesign] = useState(initialDesign.unsaved ? {} : initialDesign);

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
  } = useCanvasHistory(initialDesign.elements);
  const hasUnsavedChanges = savedDesign.elements !== elements || savedDesign.name !== canvasName;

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

  useEffect(() => {
    try {
      localStorage.setItem(draftStorageKey(accountId), JSON.stringify({
        id: canvasId, name: canvasName, elements, unsaved: hasUnsavedChanges, updatedAt: new Date().toISOString(),
      }));
    } catch {
      // The editor can still be used when browser storage is full.
    }
  }, [accountId, elements, canvasId, canvasName, hasUnsavedChanges]);

  useEffect(() => {
    setSelectedIds(ids => {
      const present = ids.filter(id => elements.some(el => el.id === id));
      return present.length === ids.length ? ids : present;
    });
  }, [elements]);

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
  }

  function handleFinishCreateElement(newEl) {
    commitElements((prev) => [...prev, newEl]);
    setSelectedIds([newEl.id]);
    setActiveTool('select');
    showStatus(`Created ${newEl.type}`);
  }

  function handleFillShape(id, color = bucketColor) {
    const target = elements.find((el) => el.id === id);
    if (!target || target.type === 'image') return;
    const paintStroke = target.type === 'line' ||
      (target.type === 'pencil' && target.strokeType && target.strokeType !== 'normal');

    commitElements((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          [paintStroke ? 'stroke' : 'fill']: color,
        };
      })
    );
    setSelectedIds([id]);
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
      showStatus('Image added to canvas');
    } catch (err) {
      showStatus(err.message || 'Could not import image', 'error');
    }
  }

  function handleUpdateElement(id, updates) {
    commitElements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  }

  function handleUpdateMultipleElements(updatesMap) {
    commitElements((prev) =>
      prev.map((item) => (updatesMap[item.id] ? { ...item, ...updatesMap[item.id] } : item))
    );
  }

  function handleDeleteSelected() {
    if (selectedIds.length === 0) return;
    commitElements((prev) => prev.filter((item) => !selectedIds.includes(item.id)));
    setSelectedIds([]);
  }

  function handleBringForward() {
    if (selectedIndex < 0 || selectedIndex >= elements.length - 1) return;
    commitElements((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(selectedIndex, 1);
      copy.splice(selectedIndex + 1, 0, item);
      return copy;
    });
  }

  function handleSendBackward() {
    if (selectedIndex <= 0) return;
    commitElements((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(selectedIndex, 1);
      copy.splice(selectedIndex - 1, 0, item);
      return copy;
    });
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
      handleFinishCreateElement(newEl);
      return;
    }

    const absPoints = points.map((v, i) => (i % 2 === 0 ? v + originX : v + originY));
    const detected = strokeType === 'normal' ? detectShape(absPoints) : null;

    if (detected) {
      const hollow = shapeStyle === 'hollow';
      handleFinishCreateElement({
        id, ...detected,
        fill: hollow ? '' : stroke,
        stroke: hollow ? stroke : '',
        strokeWidth: hollow ? strokeWidth : 0,
        rotation: 0, opacity: 1,
      });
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
    }

  }

  function handleExportPng() {
    const stage = stageRef.current;
    if (!stage) return;

    const transformer = stage.findOne('Transformer');
    const wasVisible = transformer?.visible();
    const scale = stage.scale();
    const size = stage.size();
    try {
      transformer?.hide();
      stage.scale({ x: 1, y: 1 });
      stage.size({ width: STAGE_WIDTH, height: STAGE_HEIGHT });
      const dataUrl = stage.getLayers()[0].toDataURL({
        x: 0, y: 0, width: STAGE_WIDTH, height: STAGE_HEIGHT, pixelRatio: 2,
      });
      if (!dataUrl) throw new Error('The browser could not read the canvas image.');

      const link = document.createElement('a');
      const safeName = (canvasName.trim() || 'canvas').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
      link.download = `${safeName}.png`;
      link.href = dataUrl;
      link.click();
      showStatus('Exported canvas as PNG');
    } catch (err) {
      showStatus('Could not export PNG: ' + err.message, 'error');
    } finally {
      stage.scale(scale);
      stage.size(size);
      transformer?.visible(wasVisible);
      stage.draw();
    }
  }

  const importImageRef = useRef(handleImportImage);
  importImageRef.current = handleImportImage;

  // Clipboard image paste (Ctrl+V)
  useEffect(() => {
    if (!editorActive || isNewModalOpen || isListModalOpen) return;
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
  }, [isNewModalOpen, isListModalOpen, editorActive]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!editorActive || isNewModalOpen || isListModalOpen) return;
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
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isNewModalOpen, isListModalOpen, editorActive, selectedIds, undo, redo, commitElements]);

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
    const localList = getLocalCanvases(accountId);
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
    }, accountId);
    if (!canvasId && localDoc) {
      setCanvasId(localDoc._id);
    }

    // 2. Try saving to MongoDB Cloud
    try {
      const isCloudId = canvasId && !canvasId.startsWith('local_');
      const saved = isCloudId
        ? await updateCanvas(canvasId, { name: trimmedName, elements })
        : await createCanvas({ name: trimmedName, elements });

      setCanvasId(saved._id);
      setCanvasName(current => current === canvasName ? saved.name : current);

      // Keep local copy synced with cloud ID
      saveLocalCanvas({
        _id: saved._id,
        name: saved.name,
        elements: saved.elements,
      }, accountId);

      if (localDoc && localDoc._id !== saved._id) deleteLocalCanvas(localDoc._id, accountId);
      setSavedDesign({ name: saved.name, elements });
      showStatus(`Saved "${saved.name}" successfully!`);
    } catch (err) {
      // Local save already succeeded! Do not block the user.
      if (!localDoc) {
        showStatus('Could not save this canvas in browser storage or on the server.', 'error');
        return;
      }
      setCanvasName(current => current === canvasName ? trimmedName : current);
      setSavedDesign({ name: trimmedName, elements });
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
    const localDoc = saveLocalCanvas({ name, elements: [] }, accountId);

    try {
      const created = await createCanvas({ name, elements: [] });
      setCanvasId(created._id);
      setCanvasName(created.name);
      saveLocalCanvas({ _id: created._id, name: created.name, elements: [] }, accountId);
      if (localDoc && localDoc._id !== created._id) deleteLocalCanvas(localDoc._id, accountId);
      const blank = [];
      resetHistory(blank);
      setActiveTool('select');
      setSelectedId(null);
      setSavedDesign({ name: created.name, elements: blank });
      setIsNewModalOpen(false);
      onSuccess();
      showStatus(`Created "${created.name}"`);
    } catch (err) {
      // Fall back to local canvas
      if (!localDoc) {
        setNewModalError('Could not create the canvas in browser storage or on the server.');
        return;
      }
      setCanvasId(localDoc._id);
      setCanvasName(name);
      const blank = [];
      resetHistory(blank);
      setSelectedId(null);
      setActiveTool('select');
      setSavedDesign({ name, elements: blank });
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
    const local = getLocalCanvasById(id, accountId);
    if (local && Array.isArray(local.elements)) {
      setCanvasId(local._id);
      setCanvasName(local.name);
      resetHistory(local.elements);
      setSelectedId(null);
      setActiveTool('select');
      setSavedDesign(local);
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
      const openedElements = loaded.elements || [];
      resetHistory(openedElements);
      // Cache locally
      saveLocalCanvas({
        _id: loaded._id,
        name: loaded.name,
        elements: loaded.elements || [],
      }, accountId);
      setSelectedId(null);
      setActiveTool('select');
      setSavedDesign({ name: loaded.name, elements: openedElements });
      setIsListModalOpen(false);
      showStatus(`Opened "${loaded.name}"`);
    } catch (err) {
      setListError(formatApiError(err));
    } finally {
      setIsLoadingList(false);
    }
  }

  async function handleDeleteCanvas(id) {
    if (!id.startsWith('local_')) {
      try {
        await deleteCanvas(id);
      } catch (err) {
        setListError(formatApiError(err));
        return;
      }
    }
    // Delete from local storage immediately
    deleteLocalCanvas(id, accountId);
    setSavedCanvases((prev) => prev.filter((item) => (item._id || item.id) !== id));

    if (canvasId === id) {
      setCanvasId(null);
      setCanvasName('Untitled Canvas');
      const blank = [];
      resetHistory(blank);
      setSelectedId(null);
      setSavedDesign({ name: 'Untitled Canvas', elements: blank });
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
