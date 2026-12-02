import React, { useState, useEffect, useRef } from 'react';
import {
  Utensils,
  GlassWater,
  Hand,
  Check,
  OctagonX,
  Volume2,
  Trash2,
  RotateCcw,
  Plus,
  Heart,
  Smile,
  X,
  ArrowRight,
  ThumbsUp,
  HeartHandshake,
  Play,
  Pause,
  Gauge,
  Copy,
  Pencil,
  LayoutGrid,
  ChevronDown,
  User,
  LogIn,
  LogOut,
} from 'lucide-react';

import starterTiles from './starterTiles.json';
import { useSpeech } from './useSpeech';
import { useScanner } from './useScanner';
import './AACBoard.css';
import AuthModal from '../../components/AuthModal';
import BoardBuilder from './BoardBuilder';
import { apiUrl } from '../../api';

import { ICON_OPTIONS } from './iconOptions';

const AACBoard = () => {
  // state for the sentence bar
  const [selectedWords, setSelectedWords] = useState([]);
  const { speak, stop } = useSpeech();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('aac_user'));
    } catch {
      return null;
    }
  });
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(localStorage.getItem('token')));
  const [boards, setBoards] = useState([]);
  const [activeBoard, setActiveBoard] = useState(null);
  const [isBuilderMode, setIsBuilderMode] = useState(false);
  const [isOpen, setIsOpen] = useState(false); // for opening the menu to choose a board
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // this can be login or signup
  const [authError, setAuthError] = useState(null); // clear past errors
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [boardError, setBoardError] = useState(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const boardOptionsRef = useRef(null);
  const profileButtonRef = useRef(null);
  const loginButtonRef = useRef(null);
  const editorTriggerRef = useRef(null);
  const wasEditorOpenRef = useRef(false);
  const authTriggerRef = useRef(null);
  const wasAuthModalOpenRef = useRef(false);
  const wasLoggedInRef = useRef(isLoggedIn);

  const fetchBoards = async (selectBoardId = null) => {
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const response = await fetch(apiUrl('/api/aac/boards'), { headers });
      if (!response.ok) throw new Error('Failed to fetch boards');

      const data = await response.json();
      setBoards(data);

      const findById = (id) => data.find((b) => String(b.id) === String(id));

      const boardToSelect =
        findById(selectBoardId) ||
        findById(localStorage.getItem('aac_last_board')) ||
        data.find((b) => !b.isDefault) || // first custom board
        data[0];

      setActiveBoard(boardToSelect);
    } catch (err) {
      console.error('Error fetching boards:', err);
    }
  };
  useEffect(() => {
    fetchBoards();
  }, [isLoggedIn]);
  useEffect(() => {
    if (activeBoard) localStorage.setItem('aac_last_board', activeBoard.id);
  }, [activeBoard]);

  // Load saved scan speed from localStorage (default: 1500ms = 1.5s)
  const [scanSpeed, setScanSpeed] = useState(() => {
    const saved = localStorage.getItem('aac_scan_speed');
    return saved ? Number(saved) : 1500;
  });

  const handleSelectingTile = (label) => {
    setSelectedWords((prev) => {
      return [...prev, label];
    });
    speak(label);
  };

  const isEditorOpen = isCreatingBoard || isBuilderMode;
  const [copyDraft, setCopyDraft] = useState(null); // unsaved copy

  useEffect(() => {
    if (wasEditorOpenRef.current && !isEditorOpen) {
      editorTriggerRef.current?.focus();
      editorTriggerRef.current = null;
    }
    wasEditorOpenRef.current = isEditorOpen;
  }, [isEditorOpen]);

  useEffect(() => {
    if (wasAuthModalOpenRef.current && !isAuthModalOpen) {
      if (authTriggerRef.current?.isConnected) {
        authTriggerRef.current.focus();
      } else {
        profileButtonRef.current?.focus();
      }
      authTriggerRef.current = null;
    }
    wasAuthModalOpenRef.current = isAuthModalOpen;
  }, [isAuthModalOpen]);

  useEffect(() => {
    if (wasLoggedInRef.current && !isLoggedIn) {
      loginButtonRef.current?.focus();
    }
    wasLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn]);

  // Connect useScanner hook
  const { isScanning, setIsScanning, mode, columns, activeRowIndex, activeTileIndex } = useScanner({
    totalItems: activeBoard?.tiles?.length || 0,
    scanSpeed,
    disabled: isEditorOpen,
    onSelectTile: (selectedIndex) => {
      const tile = activeBoard?.tiles?.[selectedIndex];
      if (tile) {
        handleSelectingTile(tile.label);
      }
    },
  });
  const totalRows = Math.ceil((activeBoard?.tiles?.length || 0) / columns);
  const activeScanTile = activeBoard?.tiles?.[activeRowIndex * columns + (activeTileIndex || 0)];

  useEffect(() => {
    if (isEditorOpen) setIsScanning(false);
  }, [isEditorOpen, setIsScanning]);

  const handleSpeedChange = (e) => {
    const newSpeed = Number(e.target.value);
    setScanSpeed(newSpeed);
    localStorage.setItem('aac_scan_speed', newSpeed.toString());
  };

  const handleClear = () => {
    stop();
    setSelectedWords([]);
  };

  const handleDeleteLast = () => {
    setSelectedWords((prev) => prev.slice(0, -1));
  };

  const handleRepeat = () => {
    speak(selectedWords.join(' '));
  };

  const openAuthModal = (mode = 'login', trigger = document.activeElement) => {
    setAuthError(null); // clean any past errors
    setAuthMode(mode); // Always default to login view when opened from header
    authTriggerRef.current = trigger instanceof HTMLElement ? trigger : null;
    setIsAuthModalOpen(true);

    // prevent scrolling on the background while the modal is open
    document.body.style.overflow = 'hidden';
  };

  const handleNewBoardClick = (event) => {
    if (isLoggedIn) {
      editorTriggerRef.current = event.currentTarget;
      setIsCreatingBoard(true);
    } else {
      openAuthModal('login', event.currentTarget);
    }
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    document.body.style.overflow = 'unset';
  };

  const handleCopyBoard = (event) => {
    if (!isLoggedIn) {
      openAuthModal('login', event.currentTarget);
      return;
    }
    if (!activeBoard) return;

    setBoardError(null);
    editorTriggerRef.current = event.currentTarget;
    setCopyDraft({
      title: `${activeBoard.title} (Copy)`,
      tiles: activeBoard.tiles.map(({ label, iconName, color }) => ({
        label,
        iconName,
        color,
      })),
    });
    setIsCreatingBoard(true); // opens the editor, saves nothing yet
  };

  const handleCancelCreate = () => {
    setBoardError(null);
    setCopyDraft(null);
    setIsCreatingBoard(false);
  };

  const handleSaveBoard = async (title, tiles) => {
    if (!activeBoard || activeBoard.isDefault) return;
    setBoardError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(apiUrl(`/api/aac/boards/${activeBoard.id}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, tiles }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to save changes');
      }

      await fetchBoards(activeBoard.id); // reload and stay on this board
      setIsBuilderMode(false);
    } catch (err) {
      console.error(err);
      setBoardError(err.message); // editor stays open, so edits aren't lost
    }
  };

  const handleCancelEdit = () => {
    setBoardError(null);
    setIsBuilderMode(false); // unmounting BoardBuilder discards the draft
  };

  const handleDeleteBoard = async () => {
    if (!activeBoard || activeBoard.isDefault) return;
    const confirmed = window.confirm(`Delete "${activeBoard.title}"? This cannot be undone.`);
    if (!confirmed) return;

    setBoardError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(apiUrl(`/api/aac/boards/${activeBoard.id}`), {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to delete board');
      }

      await fetchBoards(); // refresh list and fall back to default board selection
    } catch (err) {
      console.error(err);
      setBoardError(err.message);
    }
  };

  const handleCreateBoard = async (title, tiles) => {
    setBoardError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(apiUrl('/api/aac/boards'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, tiles }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to create board');
      }

      const data = await response.json();
      await fetchBoards(data.boardId); // freshly fetch boards after a new board creation
      setCopyDraft(null);
      setIsCreatingBoard(false);
    } catch (err) {
      console.error(err);
      setBoardError(err.message);
    }
  };

  const handleProfileBtn = () => {
    setIsOpen(false);
    setIsProfileMenuOpen((prev) => !prev);
  };

  const closeBoardOptions = () => {
    setIsOpen(false);
    boardOptionsRef.current?.focus();
  };

  const closeProfileMenu = () => {
    setIsProfileMenuOpen(false);
    profileButtonRef.current?.focus();
  };

  const handleLogOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('aac_user');
    setIsProfileMenuOpen(false);
    setUser(null);
    setIsLoggedIn(false);
  };

  return (
    <section className="aac-board" aria-label="AAC Communication Board">
      <div className={isEditorOpen ? 'page-chrome is-locked' : 'page-chrome'} inert={isEditorOpen}>
        <header className="header-section">
          <button
            ref={boardOptionsRef}
            type="button"
            className="board-options"
            aria-expanded={isOpen}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && isOpen) {
                event.preventDefault();
                closeBoardOptions();
              }
            }}
            onClick={() => {
              setIsProfileMenuOpen(false);
              setIsOpen((prev) => !prev);
            }}
          >
            <LayoutGrid size={18} aria-hidden="true" />
            <span>{activeBoard?.title || 'Select Board'}</span>
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {isOpen && (
            <div
              className="board-dropdown-menu"
              role="group"
              aria-label="Choose a board"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  closeBoardOptions();
                }
              }}
            >
              {boards.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setActiveBoard(b);
                    closeBoardOptions();
                  }}
                >
                  {b.title}
                </button>
              ))}
            </div>
          )}

          <button type="button" className="board-creation" onClick={handleNewBoardClick}>
            <Plus size={18} aria-hidden="true" />
            <span>New Board</span>
          </button>
          <div className="nav-auth-container">
            {isLoggedIn ? (
              <>
                <button
                  ref={profileButtonRef}
                  type="button"
                  className="user-profile-btn"
                  onClick={handleProfileBtn}
                  aria-expanded={isProfileMenuOpen}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && isProfileMenuOpen) {
                      event.preventDefault();
                      closeProfileMenu();
                    }
                  }}
                >
                  <User size={18} aria-hidden="true" />
                  <span>{user?.name || 'Account'}</span>
                </button>

                {isProfileMenuOpen && (
                  <div
                    className="profile-dropdown"
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        closeProfileMenu();
                      }
                    }}
                  >
                    <div className="profile-header">
                      <p className="profile-user-name">{user?.name || 'User'}</p>
                      <p className="profile-user-email">{user?.email || 'email@example.com'}</p>
                    </div>

                    <div className="dropdown-divider" />

                    <button type="button" className="logout-btn" onClick={handleLogOut}>
                      <LogOut size={16} aria-hidden="true" />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                ref={loginButtonRef}
                type="button"
                className="login-btn"
                onClick={(event) => openAuthModal('login', event.currentTarget)}
              >
                <LogIn size={18} aria-hidden="true" />
                <span>Log In</span>
              </button>
            )}
          </div>
        </header>

        {/* Sentence Bar */}
        <div className="sentence-bar-container">
          <div className="sentence-display" role="status" aria-live="polite">
            {selectedWords.length > 0 ? (
              selectedWords.join(' ')
            ) : (
              <span className="placeholder">Select tiles to build a sentence...</span>
            )}
          </div>

          <div className="sentence-controls">
            <button type="button" onClick={handleRepeat} disabled={selectedWords.length === 0}>
              <Volume2 aria-hidden="true" size={20} />
              <span>Repeat</span>
            </button>

            <button type="button" onClick={handleDeleteLast} disabled={selectedWords.length === 0}>
              <Trash2 aria-hidden="true" size={20} />
              <span>Delete Last</span>
            </button>

            <button type="button" onClick={handleClear} disabled={selectedWords.length === 0}>
              <RotateCcw aria-hidden="true" size={20} />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Switch Access & Scanning Toolbar */}
        <div className="scanner-toolbar">
          <div className="scan-controls-group">
            <button
              type="button"
              className={`scan-toggle-btn ${isScanning ? 'active' : ''}`}
              onClick={() => setIsScanning((prev) => !prev)}
            >
              {isScanning ? (
                <Pause size={18} aria-hidden="true" />
              ) : (
                <Play size={18} aria-hidden="true" />
              )}
              <span>{isScanning ? 'Pause Auto-Scan' : 'Start Auto-Scan'}</span>
            </button>

            <div className="speed-selector">
              <Gauge size={18} aria-hidden="true" />
              <label htmlFor="scan-speed-select">Speed:</label>
              <select id="scan-speed-select" value={scanSpeed} onChange={handleSpeedChange}>
                <option value={3000}>3.0s (Slow)</option>
                <option value={2000}>2.0s (Medium)</option>
                <option value={1500}>1.5s (Default)</option>
                <option value={1000}>1.0s (Fast)</option>
              </select>
            </div>
          </div>

          {activeBoard?.isDefault ? (
            <button type="button" className="copy-btn" onClick={handleCopyBoard}>
              <Copy size={18} aria-hidden="true" />
              <span>Make a Copy to Edit</span>
            </button>
          ) : (
            <div className="board-action-btns">
              <button
                type="button"
                className="edit-btn"
                onClick={(event) => {
                  editorTriggerRef.current = event.currentTarget;
                  setIsBuilderMode(true);
                }}
              >
                <Pencil size={18} aria-hidden="true" />
                <span>Edit Board</span>
              </button>
              <button type="button" className="delete-board-btn" onClick={handleDeleteBoard}>
                <Trash2 size={18} aria-hidden="true" />
                <span>Delete Board</span>
              </button>
            </div>
          )}
        </div>
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {isScanning && activeBoard?.tiles?.length
            ? mode === 'ROW'
              ? `Scanning row ${activeRowIndex + 1} of ${totalRows}`
              : `Scanning tile ${activeRowIndex * columns + (activeTileIndex || 0) + 1}: ${activeScanTile?.label || 'unnamed'}`
            : ''}
        </div>
      </div>

      {/* Tile Grid */}
      {boardError && (
        <p className="validation-error" role="alert">
          {boardError}
        </p>
      )}

      {isEditorOpen ? (
        <BoardBuilder
          key={isBuilderMode ? activeBoard.id : 'new'}
          initialTitle={isBuilderMode ? activeBoard.title : copyDraft?.title || ''}
          initialTiles={isBuilderMode ? activeBoard.tiles : copyDraft?.tiles || []}
          saveLabel={isBuilderMode ? 'Save Changes' : 'Save Board'}
          onSave={isBuilderMode ? handleSaveBoard : handleCreateBoard}
          onCancel={isBuilderMode ? handleCancelEdit : handleCancelCreate}
        />
      ) : (
        <main className="tiles-grid" aria-label="Communication Tiles">
          {(activeBoard?.tiles || []).map((tile, index) => {
            // Look up icon dynamically based on iconName string
            const IconComponent = ICON_OPTIONS[tile.iconName];

            // Calculate grid coordinates for scanning indicators
            const tileRow = Math.floor(index / columns);
            const tileCol = index % columns;

            const isRowActive = isScanning && tileRow === activeRowIndex;
            const isTileActive =
              isScanning && mode === 'TILE' && isRowActive && tileCol === activeTileIndex;

            return (
              <button
                key={tile.id}
                type="button"
                className={`tile-button ${isRowActive ? 'is-row-active' : ''} ${
                  isTileActive ? 'is-tile-active' : ''
                }`}
                onClick={() => handleSelectingTile(tile.label)}
              >
                {IconComponent && (
                  <IconComponent
                    className="tile-icon"
                    aria-hidden="true"
                    size={36}
                    color={tile.color}
                  />
                )}
                <span className="tile-label">{tile.label}</span>
              </button>
            );
          })}
        </main>
      )}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        onLoginSuccess={(userData) => {
          localStorage.setItem('aac_user', JSON.stringify(userData));
          setUser(userData);
          setIsLoggedIn(true);
        }}
      />
    </section>
  );
};

export default AACBoard;
