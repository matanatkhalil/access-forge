import React, { useEffect, useRef, useState } from 'react';
import TileEditor from './TileEditor';
import { Plus, Trash2 } from 'lucide-react';
import './BoardBuilder.css';
import { ICON_OPTIONS } from './iconOptions';

let keyCounter = 0;
const makeKey = () => `draft-${keyCounter++}`;

const BoardBuilder = ({
  onCancel,
  onSave,
  initialTitle = '',
  initialTiles = [],
  saveLabel = 'Save Board',
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [draftTiles, setDraftTiles] = useState(() =>
    initialTiles.map((t) => ({ ...t, _key: makeKey() }))
  );
  const [editingIndex, setEditingIndex] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const tileButtonRefs = useRef(new Map());
  const addTileButtonRef = useRef(null);
  const pendingTileFocusRef = useRef(null);

  useEffect(() => {
    if (editingIndex !== null || !pendingTileFocusRef.current) return;

    const key = pendingTileFocusRef.current;
    if (key === 'add-tile') {
      addTileButtonRef.current?.focus();
    } else {
      tileButtonRefs.current.get(key)?.focus();
    }
    pendingTileFocusRef.current = null;
  }, [draftTiles, editingIndex]);

  const addBlankTile = () => {
    const newTile = { _key: makeKey(), label: '', iconName: '', color: '#ffffff' };
    pendingTileFocusRef.current = newTile._key;
    setDraftTiles((prev) => [...prev, newTile]);
    setEditingIndex(draftTiles.length);
  };

  const updateTile = (index, updatedTile) => {
    // merge, so id and _key are preserved
    setDraftTiles((prev) => prev.map((t, i) => (i === index ? { ...t, ...updatedTile } : t)));
  };

  const removeTile = (index) => {
    const nextTile = draftTiles[index + 1] || draftTiles[index - 1];
    pendingTileFocusRef.current = nextTile?._key || 'add-tile';
    setDraftTiles((prev) => prev.filter((_, i) => i !== index));
    setEditingIndex((prev) => {
      if (prev === null || prev === index) return null;
      return prev > index ? prev - 1 : prev; // indexes shift after a deletion
    });
  };

  const handleSave = () => {
    if (!title.trim()) {
      setValidationError('Please give your board a title.');
      return;
    }
    if (draftTiles.length === 0) {
      setValidationError('Please add at least one tile before saving.');
      return;
    }
    const incompleteIndex = draftTiles.findIndex(
      (t) => !t.label?.trim() || !t.iconName || t.color === '#ffffff'
    );
    if (incompleteIndex !== -1) {
      setValidationError(
        `Tile ${incompleteIndex + 1} needs a label, icon, and color before saving.`
      );
      setEditingIndex(incompleteIndex); // jump user straight to the broken tile
      return;
    }
    setValidationError(null);
    onSave(
      title.trim(),
      draftTiles.map(({ _key, ...tile }) => tile)
    );
  };

  return (
    <div className="board-builder">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Board title"
        aria-label="Board title"
        autoFocus
      />

      {editingIndex !== null && draftTiles[editingIndex] && (
        <TileEditor
          key={draftTiles[editingIndex]._key}
          tile={draftTiles[editingIndex]}
          onSave={(updatedTile) => {
            updateTile(editingIndex, updatedTile);
            setEditingIndex(null);
          }}
          onCancel={() => setEditingIndex(null)}
          onDelete={() => removeTile(editingIndex)}
        />
      )}

      <div className="tiles-grid" aria-label="Board Builder Tiles">
        {draftTiles.map((tile, index) => {
          const IconComponent = ICON_OPTIONS[tile.iconName];
          return (
            <div key={tile._key} className="tile-button-wrapper">
              <button
                type="button"
                className={`tile-button ${editingIndex === index ? 'is-editing' : ''}`}
                ref={(element) => {
                  if (element) tileButtonRefs.current.set(tile._key, element);
                  else tileButtonRefs.current.delete(tile._key);
                }}
                onClick={() => {
                  pendingTileFocusRef.current = tile._key;
                  setEditingIndex(index);
                }}
              >
                {IconComponent && <IconComponent size={36} color={tile.color} aria-hidden="true" />}
                <span className="tile-label-text">{tile.label || 'Untitled'}</span>
              </button>
              <button
                type="button"
                className="tile-delete-btn"
                onClick={() => removeTile(index)}
                aria-label={`Delete ${tile.label || 'tile'}`}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
        <button
          ref={addTileButtonRef}
          type="button"
          className="tile-button add-tile-btn"
          onClick={addBlankTile}
        >
          <Plus size={36} aria-hidden="true" />
          <span>Add Tile</span>
        </button>
      </div>

      <div className="builder-actions">
        {validationError && (
          <p className="validation-error" role="alert">
            {validationError}
          </p>
        )}
        <div className="builder-actions-buttons">
          <button type="button" className="save-btn" onClick={handleSave}>
            {saveLabel}
          </button>
          <button type="button" className="cancel-btn" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default BoardBuilder;
