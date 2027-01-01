let allBookmarks = [];
let currentSearch = '';
let currentPage = 1;
let currentFolderId = null; // 'null' means root folder
let currentFolderPage = 1;
// Settings removed - player/visit count no longer used

// Detect Roblox theme
function detectRobloxTheme() {
  const body = document.body;
  const computedStyle = window.getComputedStyle(body);
  const bgColor = computedStyle.backgroundColor;
  
  // Check if background is light (white or close to white)
  if (bgColor && (bgColor.includes('255') || bgColor.includes('rgb(255'))) {
    return 'light';
  }
  
  // Check for Roblox light mode class
  if (body.classList.contains('light-theme') || body.hasAttribute('data-theme') && body.getAttribute('data-theme') === 'light') {
    return 'light';
  }
  
  // Check for dark mode class
  if (body.classList.contains('dark-theme') || document.documentElement.classList.contains('dark-theme')) {
    return 'dark';
  }
  
  // Default to dark
  return 'dark';
}

function getThemeColors(theme) {
  if (theme === 'light') {
    return {
      bg: '#ffffff',
      text: '#202227',
      cardBg: '#f3f3f5',
      border: '#d0d0d0',
      selected: '#e8e8ea',
      inputBg: '#ffffff',
      inputBorder: '#d0d0d0',
      muted: '#8a8a8f',
      hover: '#e8e8ea'
    };
  } else {
    return {
      bg: '#121215',
      text: '#ffffff',
      cardBg: '#232527',
      border: '#3a3d41',
      selected: '#272930',
      inputBg: '#272930',
      inputBorder: '#3a3d41',
      muted: '#b9babb',
      hover: '#272930'
    };
  }
}

// Add Material Icons with full support
const materialIcons = document.createElement('link');
materialIcons.rel = 'stylesheet';
materialIcons.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200';
document.head.appendChild(materialIcons);

// Theme detection observer
const themeObserver = new MutationObserver(() => {
  updateTheme();
});

function updateTheme() {
  const theme = detectRobloxTheme();
  const colors = getThemeColors(theme);
  document.documentElement.style.setProperty('--rbx-bg', colors.bg);
  document.documentElement.style.setProperty('--rbx-text', colors.text);
  document.documentElement.style.setProperty('--rbx-card-bg', colors.cardBg);
  document.documentElement.style.setProperty('--rbx-border', colors.border);
  document.documentElement.style.setProperty('--rbx-selected', colors.selected);
  document.documentElement.style.setProperty('--rbx-input-bg', colors.inputBg);
  document.documentElement.style.setProperty('--rbx-input-border', colors.inputBorder);
  document.documentElement.style.setProperty('--rbx-muted', colors.muted);
  document.documentElement.style.setProperty('--rbx-hover', colors.hover);
}

// Initial theme update
updateTheme();

// Watch for theme changes
themeObserver.observe(document.body, { 
  attributes: true, 
  attributeFilter: ['class', 'data-theme'] 
});
themeObserver.observe(document.documentElement, { 
  attributes: true, 
  attributeFilter: ['class', 'data-theme'] 
});

// Comprehensive Roblox-style CSS with theme support
const robloxStyles = document.createElement('style');
robloxStyles.textContent = `
  :root {
    --rbx-bg: #121215;
    --rbx-text: #ffffff;
    --rbx-card-bg: #232527;
    --rbx-border: #3a3d41;
    --rbx-selected: #272930;
    --rbx-input-bg: #272930;
    --rbx-input-border: #3a3d41;
    --rbx-muted: #b9babb;
    --rbx-hover: #272930;
  }
  
  @font-face {
    font-family: 'Gotham SSm';
    src: url('https://static.rbxcdn.com/fonts/gotham/GothamSSm-Medium.woff2') format('woff2');
    font-weight: 500;
    font-display: swap;
  }
  
  .rbx-bookmarks-section {
    margin: 32px 0;
    padding: 0;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", sans-serif;
    background: var(--rbx-bg);
    border-radius: 8px;
  }
  
  .rbx-bookmarks-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
    flex-wrap: wrap;
    gap: 16px;
  }
  
  .rbx-bookmarks-title {
    font-size: 32px;
    font-weight: 700;
    color: var(--rbx-text);
    margin: 0;
    letter-spacing: -0.5px;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .rbx-breadcrumb {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 18px;
    color: var(--rbx-muted);
    margin-top: 4px;
  }
  
  .rbx-breadcrumb-item {
    cursor: pointer;
    color: var(--rbx-muted);
  }
  
  .rbx-breadcrumb-item:hover {
    color: var(--rbx-text);
  }
  
  .rbx-breadcrumb-separator {
    font-size: 16px;
    color: var(--rbx-muted);
  }
  
  .rbx-bookmarks-title .material-symbols-outlined {
    font-size: 32px;
    color: #335fff;
    font-variation-settings: 'FILL' 1;
  }
  
  .rbx-controls-container {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  
  .rbx-search-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }
  
  .rbx-search-input {
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 6px;
    padding: 10px 40px 10px 36px;
    color: var(--rbx-text);
    font-size: 14px;
    font-weight: 400;
    width: 280px;
    height: 40px;
    outline: none;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", sans-serif;
  }
  
  .rbx-search-input:focus {
    border-color: #335fff;
    background: var(--rbx-input-bg);
  }
  
  .rbx-search-input::placeholder {
    color: var(--rbx-muted);
  }
  
  .rbx-search-icon {
    position: absolute;
    left: 12px;
    color: var(--rbx-muted);
    font-size: 20px;
    pointer-events: none;
  }
  
  .rbx-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 10px 16px;
    background: #335fff;
    color: #ffffff;
    border: none;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", sans-serif;
    cursor: pointer;
    height: 40px;
  }
  
  .rbx-btn:hover {
    background: #4a6fff;
  }
  
  .rbx-btn:active {
    opacity: 0.85;
  }
  
  .rbx-btn.loading {
    pointer-events: none;
    opacity: 0.8;
  }
  
  .rbx-btn.loading .material-symbols-outlined {
    display: none;
  }
  
  .rbx-btn.loading::after {
    content: '';
    width: 16px;
    height: 16px;
    border: 2px solid #ffffff;
    border-radius: 50%;
    border-top-color: transparent;
    animation: spin 0.8s linear infinite;
    display: block;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  
  .rbx-btn-secondary {
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    color: var(--rbx-text);
  }
  
  .rbx-btn-secondary:hover {
    background: var(--rbx-hover);
    border-color: var(--rbx-border);
  }
  
  .rbx-folder-section {
    margin-bottom: 24px;
    position: relative;
  }
  
  .rbx-folder-section-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--rbx-text);
    margin: 0 0 12px 0;
  }
  
  .rbx-folder-grid {
    display: flex;
    gap: 12px;
    flex-wrap: nowrap;
    margin-bottom: 24px;
    overflow: hidden;
  }
  
  .rbx-folder-card {
    background: var(--rbx-card-bg);
    border: 1px solid var(--rbx-border);
    border-radius: 10px;
    padding: 12px 16px;
    cursor: pointer;
    text-decoration: none;
    color: inherit;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 140px;
    flex-shrink: 0;
    position: relative;
  }
  
  .rbx-folder-card:hover {
    border-color: #335fff;
    background: var(--rbx-hover);
  }
  
  .rbx-folder-card.drag-over {
    border-color: #335fff;
    background: var(--rbx-selected);
    border-style: dashed;
  }
  
  .rbx-folder-card-delete {
    position: absolute;
    top: 4px;
    right: 4px;
    background: rgba(18, 18, 21, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 4px;
    padding: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    z-index: 10;
  }
  
  .rbx-folder-card:hover .rbx-folder-card-delete {
    opacity: 1;
  }
  
  .rbx-folder-card-delete:hover {
    background: rgba(220, 38, 38, 0.9);
    border-color: rgba(255, 255, 255, 0.3);
  }
  
  .rbx-folder-card-delete .material-symbols-outlined {
    font-size: 14px;
    color: #ffffff;
    font-variation-settings: 'FILL' 0, 'wght' 500;
  }
  
  .rbx-folder-icon {
    font-size: 20px;
    color: #335fff;
    font-variation-settings: 'FILL' 1;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .rbx-folder-icon-emoji {
    font-size: 20px;
    line-height: 1;
  }
  
  .rbx-emoji-picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 300px;
    overflow: hidden;
    padding: 12px;
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 8px;
    margin-top: 12px;
  }
  
  .rbx-emoji-search {
    width: 100%;
    padding: 8px 12px;
    background: var(--rbx-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 6px;
    color: var(--rbx-text);
    font-size: 14px;
    font-family: inherit;
  }
  
  .rbx-emoji-search:focus {
    outline: none;
    border-color: var(--rbx-input-focus-border);
  }
  
  .rbx-emoji-picker-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
    max-height: 240px;
    overflow-y: auto;
    padding: 4px;
  }
  
  .rbx-emoji-picker-item {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    cursor: pointer;
    border-radius: 6px;
    transition: background 0.15s;
  }
  
  .rbx-emoji-picker-item:hover {
    background: var(--rbx-hover);
  }
  
  .rbx-emoji-picker-btn {
    background: var(--rbx-secondary-btn-bg);
    border: 1px solid var(--rbx-secondary-btn-border);
    border-radius: 6px;
    padding: 8px 12px;
    color: var(--rbx-text);
    font-size: 14px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    transition: all 0.15s;
  }
  
  .rbx-emoji-picker-btn:hover {
    background: var(--rbx-secondary-btn-hover-bg);
    border-color: var(--rbx-secondary-btn-hover-border);
  }
  
  .rbx-emoji-preview {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 8px;
    font-size: 24px;
    margin-right: 12px;
  }
  
  .rbx-emoji-selector {
    display: flex;
    align-items: center;
    margin-top: 12px;
  }
  
  /* Emoji Picker Modal */
  .rbx-emoji-picker-modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
  }
  
  .rbx-emoji-picker-modal.show {
    opacity: 1;
    pointer-events: all;
  }
  
  .rbx-emoji-picker-modal-content {
    background: var(--rbx-bg);
    border-radius: 11px;
    width: 90%;
    max-width: 320px;
    max-height: 500px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    transform: scale(0.95);
    transition: transform 0.2s ease;
    margin: auto;
  }
  
  .rbx-emoji-picker-modal.show .rbx-emoji-picker-modal-content {
    transform: scale(1);
  }
  
  .rbx-emoji-picker-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--rbx-input-border);
  }
  
  .rbx-emoji-picker-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--rbx-text);
    margin: 0;
  }
  
  .rbx-emoji-picker-close {
    background: none;
    border: none;
    color: var(--rbx-text);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    transition: background 0.15s;
  }
  
  .rbx-emoji-picker-close:hover {
    background: var(--rbx-hover);
  }
  
  .rbx-emoji-picker-search-wrapper {
    position: relative;
    padding: 12px 14px;
    border-bottom: 1px solid var(--rbx-input-border);
  }
  
  .rbx-emoji-picker-search {
    width: 100%;
    padding: 10px 12px 10px 40px;
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 8px;
    color: var(--rbx-text);
    font-size: 14px;
    font-family: inherit;
  }
  
  .rbx-emoji-picker-search:focus {
    outline: none;
    border-color: var(--rbx-input-focus-border);
  }
  
  .rbx-emoji-search-icon {
    position: absolute;
    left: 32px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 18px;
    color: var(--rbx-text-secondary);
    pointer-events: none;
  }
  
  .rbx-emoji-picker-modal .rbx-emoji-picker-grid {
    max-height: calc(500px - 140px);
    padding: 10px 14px;
    overflow-y: auto;
  }
  
  .rbx-emoji-picker-empty {
    text-align: center;
    padding: 40px 20px;
    color: var(--rbx-text-secondary);
    font-size: 14px;
  }
  
  .rbx-folder-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--rbx-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 120px;
  }
  
  .rbx-folder-count {
    font-size: 12px;
    color: var(--rbx-muted);
    margin-left: auto;
  }
  
  .rbx-game-grid {
    display: flex;
    flex-wrap: nowrap;
    gap: 16px;
    margin-bottom: 24px;
    overflow: hidden;
  }
  
  .rbx-game-card {
    flex-shrink: 0;
    width: 160px;
    min-width: 160px;
    max-width: 160px;
    background: var(--rbx-card-bg);
    border: 1px solid var(--rbx-border);
    border-radius: 11px;
    overflow: hidden;
    cursor: pointer;
    text-decoration: none;
    color: inherit;
    display: flex;
    flex-direction: column;
    position: relative;
  }
  
  .rbx-game-card.dragging {
    opacity: 0.5;
    border: 2px dashed #335fff;
  }
  
  .rbx-game-card:hover {
    border-color: var(--rbx-border);
    background: var(--rbx-hover);
  }
  
  .rbx-game-card-image-wrapper {
    position: relative;
    width: 100%;
    aspect-ratio: 1 / 1;
    overflow: visible;
    background: #1a1b1e;
  }
  
  .rbx-game-card-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 11px 11px 0 0;
  }
  
  .rbx-game-card-actions {
    position: absolute;
    top: 50%;
    right: 8px;
    transform: translateY(-50%) translateX(100%);
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 10;
    opacity: 0;
    transition: transform 0.25s ease, opacity 0.25s ease;
  }
  
  .rbx-game-card:hover .rbx-game-card-actions {
    transform: translateY(-50%) translateX(0);
    opacity: 1;
  }
  
  .rbx-game-card-pinned-icon {
    position: absolute;
    top: 8px;
    left: 8px;
    width: 24px;
    height: 24px;
    background: rgba(18, 18, 21, 0.9);
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 11;
  }
  
  .rbx-game-card-pinned-icon .material-symbols-outlined {
    font-size: 16px;
    color: #335fff;
    font-variation-settings: 'FILL' 1;
  }
  
  .rbx-game-card-action {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    background: #335fff;
    border: none;
    padding: 0;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
    transition: all 0.2s ease;
  }
  
  .rbx-game-card-action:hover {
    background: #4a6fff;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    transform: scale(1.05);
  }
  
  .rbx-game-card-action .material-symbols-outlined {
    font-size: 20px;
    color: #ffffff;
    font-variation-settings: 'FILL' 0, 'wght' 500;
  }
  
  .rbx-game-card-pin {
    background: #335fff;
  }
  
  .rbx-game-card-pin:hover {
    background: #4a6fff;
  }
  
  .rbx-game-card-pin .material-symbols-outlined {
    color: #ffffff;
    font-variation-settings: 'FILL' 0, 'wght' 500;
  }
  
  .rbx-game-card-pin.pinned .material-symbols-outlined {
    color: #ffffff;
    font-variation-settings: 'FILL' 1;
  }
  
  .rbx-game-card-note.has-note {
    background: #335fff;
  }
  
  .rbx-game-card-note.has-note .material-symbols-outlined {
    color: #ffffff;
    font-variation-settings: 'FILL' 1;
  }
  
  .rbx-game-card-delete {
    background: #dc2626;
  }
  
  .rbx-game-card-delete:hover {
    background: #ef4444;
  }
  
  .rbx-game-card-delete .material-symbols-outlined {
    font-size: 20px;
    color: #ffffff;
    font-variation-settings: 'FILL' 0, 'wght' 500;
  }
  
  .rbx-game-card-content {
    padding: 16px;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .rbx-game-card-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--rbx-text);
    margin: 0;
    line-height: 1.4;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: 44px;
  }
  
  .rbx-game-card-stats {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12px;
    color: var(--rbx-muted);
  }
  
  .rbx-game-card-stat {
    display: flex;
    align-items: center;
    gap: 3px;
  }
  
  .rbx-game-card-stat .material-symbols-outlined {
    font-size: 14px;
    color: var(--rbx-muted);
    font-variation-settings: 'FILL' 0, 'wght' 500;
  }
  
  .rbx-game-card-stat-value {
    font-weight: 500;
    color: var(--rbx-muted);
    font-size: 12px;
  }
  
  .rbx-empty-state {
    text-align: center;
    padding: 60px 20px;
    color: var(--rbx-muted);
  }
  
  .rbx-empty-state-icon {
    font-size: 64px;
    color: var(--rbx-border);
    margin-bottom: 16px;
  }
  
  .rbx-empty-state-text {
    font-size: 18px;
    font-weight: 500;
    color: var(--rbx-muted);
    margin: 0;
  }
  
  .rbx-pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
    margin-top: 32px;
  }
  
  .rbx-pagination-btn {
    min-width: 36px;
    height: 36px;
    padding: 0 12px;
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 6px;
    color: var(--rbx-text);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", sans-serif;
  }
  
  .rbx-pagination-btn:hover {
    background: var(--rbx-hover);
    border-color: #335fff;
  }
  
  .rbx-pagination-btn.active {
    background: #335fff;
    border-color: #335fff;
    color: #ffffff;
  }
  
  .rbx-pagination-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  
  .rbx-note-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.75);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    opacity: 0;
    padding: 20px;
  }
  
  .rbx-note-modal.show {
    opacity: 1;
  }
  
  .rbx-note-modal-content {
    background: var(--rbx-card-bg);
    border: 1px solid var(--rbx-border);
    border-radius: 10px;
    padding: 24px;
    width: 100%;
    max-width: 500px;
    max-height: calc(100vh - 40px);
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin: auto;
  }
  
  .rbx-note-modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .rbx-note-modal-title {
    font-size: 20px;
    font-weight: 600;
    color: var(--rbx-text);
    margin: 0;
  }
  
  .rbx-note-modal-close {
    background: transparent;
    border: none;
    color: var(--rbx-muted);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
  }
  
  .rbx-note-modal-close:hover {
    background: var(--rbx-hover);
  }
  
  .rbx-note-modal-close .material-symbols-outlined {
    font-size: 20px;
  }
  
  .rbx-note-modal-game-name {
    font-size: 14px;
    color: var(--rbx-muted);
    margin: -8px 0 0 0;
  }
  
  .rbx-note-textarea {
    background: var(--rbx-input-bg);
    border: 1px solid var(--rbx-input-border);
    border-radius: 6px;
    padding: 12px;
    color: var(--rbx-text);
    font-size: 14px;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", sans-serif;
    resize: vertical;
    min-height: 140px;
    max-height: 400px;
    outline: none;
    line-height: 1.5;
  }
  
  .rbx-note-textarea:focus {
    border-color: #335fff;
    background: var(--rbx-input-bg);
  }
  
  .rbx-note-textarea::placeholder {
    color: var(--rbx-muted);
  }
  
  .rbx-note-modal-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 4px;
  }
  
  .rbx-game-card-note-preview {
    font-size: 12px;
    color: var(--rbx-muted);
    margin-top: 4px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
  }
`;
document.head.appendChild(robloxStyles);

function renderFolders(folderContainer, bookmarks, page = 1) {
  folderContainer.innerHTML = '';
  
  const folders = bookmarks.filter(b => {
    if (b.type !== 'folder') return false;
    const matchesFolder = (b.parentId || null) === currentFolderId;
    return matchesFolder;
  });
  
  if (folders.length === 0) return null;
  
  // Calculate items per row based on container width
  const calculateItemsPerRow = () => {
    const container = folderContainer.closest('.rbx-folder-section') || folderContainer.parentElement;
    const containerWidth = container?.clientWidth || 1200;
    const itemWidth = 152; // 140px min-width + 12px gap
    return Math.max(1, Math.floor(containerWidth / itemWidth));
  };
  
  const itemsPerRow = calculateItemsPerRow();
  const itemsPerPage = itemsPerRow;
  const startIndex = (page - 1) * itemsPerPage;
  const paginated = folders.slice(startIndex, startIndex + itemsPerPage);
  const totalPages = Math.ceil(folders.length / itemsPerPage);
  
  paginated.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'rbx-folder-card';
    
    // Drop zone handlers
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.classList.add('drag-over');
    });
    
    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });
    
    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const draggedId = e.dataTransfer.getData('text/plain');
      
      if (draggedId && draggedId !== item.id) {
        chrome.storage.local.get(['bookmarkedGames'], (result) => {
          let bookmarks = result.bookmarkedGames || [];
          const draggedItem = bookmarks.find(b => b.id === draggedId);
          if (draggedItem) {
            draggedItem.parentId = item.id;
            chrome.storage.local.set({ bookmarkedGames: bookmarks }, () => {
              loadBookmarks();
            });
          }
        });
      }
    });
    
    card.addEventListener('click', (e) => {
      // Don't navigate if clicking delete button
      if (e.target.closest('.rbx-folder-card-delete')) return;
      currentFolderId = item.id;
      currentPage = 1;
      currentFolderPage = 1;
      createBookmarksSection(allBookmarks);
    });

    const icon = document.createElement('span');
    // Prevent flickering by setting icon content immediately without transitions
    if (item.icon || item.emoji) {
      // Use stored emoji as folder icon (same size as material icon - 20px)
      icon.className = 'rbx-folder-icon rbx-folder-icon-emoji';
      icon.textContent = item.icon || item.emoji;
      icon.style.opacity = '1';
    } else {
      // Use default material icon
      icon.className = 'material-symbols-outlined rbx-folder-icon';
      icon.textContent = 'folder';
      icon.style.opacity = '1';
    }
    
    const name = document.createElement('div');
    name.className = 'rbx-folder-name';
    name.textContent = item.name;
    
    const count = allBookmarks.filter(b => b.parentId === item.id).length;
    const countText = document.createElement('div');
    countText.className = 'rbx-folder-count';
    countText.textContent = `${count}`;
    
    // Delete button
    const deleteBtn = document.createElement('div');
    deleteBtn.className = 'rbx-folder-card-delete';
    deleteBtn.title = 'Delete folder';
    const deleteIcon = document.createElement('span');
    deleteIcon.className = 'material-symbols-outlined';
    deleteIcon.textContent = 'close';
    deleteBtn.appendChild(deleteIcon);
    
    deleteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const itemsInFolder = allBookmarks.filter(b => b.parentId === item.id);
      
      if (itemsInFolder.length > 0) {
        if (confirm(`Delete folder "${item.name}"? ${itemsInFolder.length} item(s) inside will be moved to the current folder.`)) {
          deleteFolder(item.id);
        }
      } else {
        if (confirm(`Delete folder "${item.name}"?`)) {
          deleteFolder(item.id);
        }
      }
    });
    
    card.appendChild(icon);
    card.appendChild(name);
    card.appendChild(countText);
    card.appendChild(deleteBtn);
    folderContainer.appendChild(card);
  });
  
  return { folders, paginated, itemsPerPage, totalPages };
}

function renderGameGrid(grid, bookmarks, page = 1, search = '') {
  grid.innerHTML = '';
  
  // Only show games, not folders
  const gamesOnly = bookmarks.filter(b => b.type !== 'folder' || !b.type);
  
  const filtered = gamesOnly.filter(b => {
    // Filter by search
    const searchLower = search.toLowerCase();
    const matchesSearch = !search || 
                          b.name.toLowerCase().includes(searchLower) || 
                          (b.note && b.note.toLowerCase().includes(searchLower));
    
    // Filter by folder
    const matchesFolder = (b.parentId || null) === currentFolderId;
    
    return matchesSearch && matchesFolder;
  });
  
  // Calculate items per row based on container width (same logic as folders)
  const calculateItemsPerRow = () => {
    const container = grid.closest('.rbx-bookmarks-section') || grid.parentElement;
    const containerWidth = container?.clientWidth || 1200;
    const itemWidth = 176; // 160px card width + 16px gap
    return Math.max(1, Math.floor(containerWidth / itemWidth));
  };
  
  const itemsPerRow = calculateItemsPerRow();
  const itemsPerPage = itemsPerRow;
  const startIndex = (page - 1) * itemsPerPage;
  const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

  if (paginated.length === 0) {
    const emptyState = document.createElement('div');
    emptyState.className = 'rbx-empty-state';
    emptyState.style.gridColumn = '1 / -1';
    
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined rbx-empty-state-icon';
    icon.textContent = currentFolderId ? 'folder_open' : 'bookmark_border';
    icon.style.fontSize = '64px';
    icon.style.display = 'block';
    
    const text = document.createElement('p');
    text.className = 'rbx-empty-state-text';
    text.textContent = currentFolderId ? 'This folder is empty.' : (search ? 'No items found matching your search.' : 'No bookmarked games yet. Start bookmarking!');
    
    emptyState.appendChild(icon);
    emptyState.appendChild(text);
    grid.appendChild(emptyState);
    return;
  }

  grid.style.gridColumn = '';

  // Filter out folders - games only  
  paginated.forEach((game) => {
    if (game.type === 'folder') return;
    const card = document.createElement('a');
    card.className = 'rbx-game-card';
    card.href = game.url;
    card.target = '_blank';
    card.draggable = true;
    
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', game.id);
      card.classList.add('dragging');
    });
    
    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
    });

    // Image wrapper
    const imageWrapper = document.createElement('div');
    imageWrapper.className = 'rbx-game-card-image-wrapper';
    
    // Pinned icon on left
    if (game.pinned) {
      const pinnedIcon = document.createElement('div');
      pinnedIcon.className = 'rbx-game-card-pinned-icon';
      const pinIcon = document.createElement('span');
      pinIcon.className = 'material-symbols-outlined';
      pinIcon.textContent = 'push_pin';
      pinnedIcon.appendChild(pinIcon);
      imageWrapper.appendChild(pinnedIcon);
    }
    
    const img = document.createElement('img');
    img.className = 'rbx-game-card-image';
    img.alt = game.name;
    img.loading = 'lazy';
    imageWrapper.appendChild(img);

    // Actions container (pin and note)
    const actionsContainer = document.createElement('div');
    actionsContainer.className = 'rbx-game-card-actions';

    // Pin button
    const pinBtn = document.createElement('button');
    pinBtn.className = `rbx-game-card-action rbx-game-card-pin ${game.pinned ? 'pinned' : ''}`;
    pinBtn.title = game.pinned ? 'Unpin' : 'Pin';
    const pinIcon = document.createElement('span');
    pinIcon.className = 'material-symbols-outlined';
    pinIcon.textContent = 'push_pin';
    pinBtn.appendChild(pinIcon);

    pinBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      chrome.storage.local.get(['bookmarkedGames'], (result) => {
        let bookmarks = result.bookmarkedGames || [];
        const index = bookmarks.findIndex(b => (b.id && b.id === game.id) || (b.url && b.url === game.url));
        if (index !== -1) {
          bookmarks[index].pinned = !bookmarks[index].pinned;
          chrome.storage.local.set({ bookmarkedGames: bookmarks }, () => {
            loadBookmarks();
          });
        }
      });
    });

    // Note button
    const noteBtn = document.createElement('button');
    noteBtn.className = `rbx-game-card-action rbx-game-card-note ${game.note ? 'has-note' : ''}`;
    noteBtn.title = game.note ? 'Edit note' : 'Add note';
    const noteIcon = document.createElement('span');
    noteIcon.className = 'material-symbols-outlined';
    noteIcon.textContent = 'note';
    noteBtn.appendChild(noteIcon);

    noteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openNoteModal(game);
    });

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'rbx-game-card-action rbx-game-card-delete';
    deleteBtn.title = 'Delete bookmark';
    const deleteIcon = document.createElement('span');
    deleteIcon.className = 'material-symbols-outlined';
    deleteIcon.textContent = 'delete';
    deleteBtn.appendChild(deleteIcon);
    
    deleteBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (confirm(`Delete bookmark "${game.name}"?`)) {
        chrome.storage.local.get(['bookmarkedGames'], (result) => {
          let bookmarks = result.bookmarkedGames || [];
          bookmarks = bookmarks.filter(b => {
            if (b.id && b.id === game.id) return false;
            if (b.url && b.url === game.url && !b.id) return false;
            return true;
          });
          chrome.storage.local.set({ bookmarkedGames: bookmarks }, () => {
            loadBookmarks();
          });
        });
      }
    });

    actionsContainer.appendChild(pinBtn);
    actionsContainer.appendChild(noteBtn);
    actionsContainer.appendChild(deleteBtn);
    imageWrapper.appendChild(actionsContainer);
    card.appendChild(imageWrapper);

    // Content
    const content = document.createElement('div');
    content.className = 'rbx-game-card-content';
    
    const name = document.createElement('h3');
    name.className = 'rbx-game-card-title';
    name.innerHTML = game.name; // Use innerHTML to preserve emojis
    content.appendChild(name);
    
    // Note preview
    if (game.note) {
      const notePreview = document.createElement('div');
      notePreview.className = 'rbx-game-card-note-preview';
      notePreview.textContent = game.note;
      content.appendChild(notePreview);
    }
    
    card.appendChild(content);
    grid.appendChild(card);

    // Load thumbnail (only once, prevent flickering)
    if (game.universeId) {
      // Use a cache key to prevent reloading same image
      const cacheKey = `thumb_${game.universeId}_${game.id || game.url}`;
      if (!img.dataset.cacheKey || img.dataset.cacheKey !== cacheKey) {
        img.dataset.cacheKey = cacheKey;
        
        fetch(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${game.universeId}&returnPolicy=PlaceHolder&size=512x512&format=Png`)
      .then(res => res.json())
      .then(data => {
        const url = data?.data?.[0]?.imageUrl;
          if (url && img.dataset.cacheKey === cacheKey) { // Only set if cache key matches
            img.src = url;
            img.onerror = () => {
              if (img.dataset.cacheKey === cacheKey) {
                img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect fill="%23232527"/></svg>';
              }
            };
          }
        })
        .catch(() => {
          if (img.dataset.cacheKey === cacheKey) {
            img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect fill="%23232527"/></svg>';
          }
        });
      }
    } else {
      img.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect fill="%23232527"/></svg>';
    }
  });
}

function createBookmarksSection(bookmarks) {
  const existing = document.querySelector('.rbx-bookmarks-section');
  if (existing) existing.remove();

  const section = document.createElement('div');
  section.className = 'rbx-bookmarks-section';

  // Header
  const header = document.createElement('div');
  header.className = 'rbx-bookmarks-header';

  const title = document.createElement('h2');
  title.className = 'rbx-bookmarks-title';
  const titleIcon = document.createElement('span');
  titleIcon.className = 'material-symbols-outlined';
  titleIcon.textContent = 'bookmark';
  const titleText = document.createTextNode('Bookmarked Games');
  title.appendChild(titleIcon);
  title.appendChild(titleText);

  // Controls
  const controls = document.createElement('div');
  controls.className = 'rbx-controls-container';

  // Search wrapper
  const searchWrapper = document.createElement('div');
  searchWrapper.className = 'rbx-search-wrapper';
  const searchIcon = document.createElement('span');
  searchIcon.className = 'material-symbols-outlined rbx-search-icon';
  searchIcon.textContent = 'search';
  const searchInput = document.createElement('input');
  searchInput.className = 'rbx-search-input';
  searchInput.type = 'text';
  searchInput.placeholder = 'Search bookmarks...';
  searchInput.value = currentSearch;
  searchInput.addEventListener('input', () => {
    currentSearch = searchInput.value;
    currentPage = 1;
    renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
    updatePagination();
  });
  searchWrapper.appendChild(searchIcon);
  searchWrapper.appendChild(searchInput);

  // Create Folder Button
  const createFolderBtn = document.createElement('button');
  createFolderBtn.className = 'rbx-btn rbx-btn-secondary';
  const createFolderIcon = document.createElement('span');
  createFolderIcon.className = 'material-symbols-outlined';
  createFolderIcon.textContent = 'create_new_folder';
  createFolderIcon.style.fontSize = '18px';
  createFolderBtn.appendChild(createFolderIcon);
  const createFolderText = document.createTextNode('New Folder');
  createFolderBtn.appendChild(createFolderText);
  createFolderBtn.addEventListener('click', openCreateFolderModal);

  // Refresh button
  const refreshBtn = document.createElement('button');
  refreshBtn.className = 'rbx-btn rbx-btn-secondary';
  const refreshIcon = document.createElement('span');
  refreshIcon.className = 'material-symbols-outlined';
  refreshIcon.textContent = 'refresh';
  refreshIcon.style.fontSize = '18px';
  refreshBtn.appendChild(refreshIcon);
  refreshBtn.addEventListener('click', () => {
    refreshBtn.classList.add('loading');
    loadBookmarks();
    setTimeout(() => refreshBtn.classList.remove('loading'), 1000);
  });

  controls.appendChild(searchWrapper);
  controls.appendChild(createFolderBtn);
  controls.appendChild(refreshBtn);
  
  // Breadcrumbs - build path from root to current folder
  const buildBreadcrumbs = () => {
    const breadcrumbsContainer = document.createElement('div');
    breadcrumbsContainer.className = 'rbx-breadcrumb';
    
    const path = [];
    let folderId = currentFolderId;
    
    // Build path backwards
    while (folderId) {
      const folder = allBookmarks.find(b => b.id === folderId);
      if (folder) {
        path.unshift(folder);
        folderId = folder.parentId || null;
      } else {
        break;
      }
    }
    
    // Home button
    const rootItem = document.createElement('span');
    rootItem.className = 'rbx-breadcrumb-item';
    rootItem.textContent = 'Home';
    if (currentFolderId) {
      rootItem.style.cursor = 'pointer';
      rootItem.addEventListener('click', () => {
        currentFolderId = null;
        currentPage = 1;
        currentFolderPage = 1;
        createBookmarksSection(allBookmarks);
      });
    }
    breadcrumbsContainer.appendChild(rootItem);
    
    // Add path items
    path.forEach((folder, index) => {
      const separator = document.createElement('span');
      separator.className = 'rbx-breadcrumb-separator material-symbols-outlined';
      separator.textContent = 'chevron_right';
      breadcrumbsContainer.appendChild(separator);
      
      const folderItem = document.createElement('span');
      folderItem.className = 'rbx-breadcrumb-item';
      folderItem.textContent = folder.name;
      if (index < path.length - 1) {
        folderItem.style.cursor = 'pointer';
        folderItem.addEventListener('click', () => {
          currentFolderId = folder.id;
          currentPage = 1;
          currentFolderPage = 1;
          createBookmarksSection(allBookmarks);
        });
      }
      breadcrumbsContainer.appendChild(folderItem);
    });
    
    return breadcrumbsContainer;
  };
  
  header.appendChild(title);
  header.appendChild(controls);
  section.appendChild(header);
  
  // Add breadcrumbs if in a folder (before folder section)
  if (currentFolderId) {
    const breadcrumbs = buildBreadcrumbs();
    section.appendChild(breadcrumbs);
  }
  
  // Folder section (above games)
  const folderSection = document.createElement('div');
  folderSection.className = 'rbx-folder-section';
  
  const folderSectionTitle = document.createElement('h3');
  folderSectionTitle.className = 'rbx-folder-section-title';
  folderSectionTitle.textContent = 'Folders';
  folderSection.appendChild(folderSectionTitle);
  
  // Folder container
  const folderContainer = document.createElement('div');
  folderContainer.className = 'rbx-folder-container';
  
  const folderGrid = document.createElement('div');
  folderGrid.className = 'rbx-folder-grid';
  
  // Folder pagination
  let folderPaginationContainer = null;
  
  function updateFolderPagination() {
    if (folderPaginationContainer) {
      folderPaginationContainer.remove();
      folderPaginationContainer = null;
    }
    
    // Calculate items per row based on container width
    const calculateItemsPerRow = () => {
      const containerWidth = folderContainer.parentElement?.clientWidth || section.clientWidth || 1200;
      const itemWidth = 152; // 140px min-width + 12px gap
      return Math.max(1, Math.floor(containerWidth / itemWidth));
    };
    
    const itemsPerRow = calculateItemsPerRow();
    const folderResult = renderFolders(folderGrid, allBookmarks, currentFolderPage);
    
    if (!folderResult) {
      folderContainer.appendChild(folderGrid);
      return;
    }
    
    const { folders, totalPages } = folderResult;
    
    if (totalPages > 1) {
      folderPaginationContainer = document.createElement('div');
      folderPaginationContainer.className = 'rbx-pagination';
      folderPaginationContainer.style.marginTop = '12px';
      folderPaginationContainer.style.marginBottom = '0';
      
      // Previous button
      const prevBtn = document.createElement('button');
      prevBtn.className = 'rbx-pagination-btn';
      prevBtn.disabled = currentFolderPage === 1;
      const prevIcon = document.createElement('span');
      prevIcon.className = 'material-symbols-outlined';
      prevIcon.textContent = 'chevron_left';
      prevIcon.style.fontSize = '18px';
      prevBtn.appendChild(prevIcon);
      prevBtn.addEventListener('click', () => {
        if (currentFolderPage > 1) {
          currentFolderPage--;
          updateFolderPagination();
        }
      });
      folderPaginationContainer.appendChild(prevBtn);
      
      // Page info
      const pageInfo = document.createElement('span');
      pageInfo.textContent = `${currentFolderPage} / ${totalPages}`;
      pageInfo.style.color = 'var(--rbx-text)';
      pageInfo.style.padding = '0 8px';
      folderPaginationContainer.appendChild(pageInfo);
      
      // Next button
      const nextBtn = document.createElement('button');
      nextBtn.className = 'rbx-pagination-btn';
      nextBtn.disabled = currentFolderPage === totalPages;
      const nextIcon = document.createElement('span');
      nextIcon.className = 'material-symbols-outlined';
      nextIcon.textContent = 'chevron_right';
      nextIcon.style.fontSize = '18px';
      nextBtn.appendChild(nextIcon);
      nextBtn.addEventListener('click', () => {
        if (currentFolderPage < totalPages) {
          currentFolderPage++;
          updateFolderPagination();
        }
      });
      folderPaginationContainer.appendChild(nextBtn);
      
      folderSection.appendChild(folderPaginationContainer);
    }
    
    folderContainer.appendChild(folderGrid);
  }
  
  // Watch for window resize to recalculate pagination
  let folderResizeTimeout;
  const handleFolderResize = () => {
    clearTimeout(folderResizeTimeout);
    folderResizeTimeout = setTimeout(() => {
      // Don't reset page, just recalculate
      updateFolderPagination();
    }, 150);
  };
  
  const resizeObserver = new ResizeObserver(handleFolderResize);
  
  if (folderContainer) {
    resizeObserver.observe(folderContainer);
  }
  
  window.addEventListener('resize', handleFolderResize);
  
  updateFolderPagination();
  folderSection.appendChild(folderContainer);
  
  // Only show folders if there are any
  if (folderGrid.children.length > 0) {
    section.appendChild(folderSection);
  }

  // Game grid
  const grid = document.createElement('div');
  grid.className = 'rbx-game-grid';
  section.appendChild(grid);
  
  // Watch for window resize to recalculate game pagination
  let resizeTimeout;
  const handleResize = () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      // Re-render with current page (don't reset, just recalculate)
      renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
      updatePagination();
    }, 150);
  };
  
  const gameResizeObserver = new ResizeObserver(handleResize);
  
  if (grid) {
    gameResizeObserver.observe(grid);
  }
  
  window.addEventListener('resize', handleResize);

  // Pagination
  let paginationContainer = null;
  
  function updatePagination() {
    if (paginationContainer) {
      paginationContainer.remove();
      paginationContainer = null;
    }

    // Only show games, not folders, for pagination
    const gamesOnly = allBookmarks.filter(b => b.type !== 'folder' || !b.type);
    
    const filtered = gamesOnly.filter(b => {
      // Filter by search
      const searchLower = currentSearch.toLowerCase();
      const matchesSearch = !currentSearch || 
                            b.name.toLowerCase().includes(searchLower) || 
                            (b.note && b.note.toLowerCase().includes(searchLower));
                            
      // Filter by folder
      const matchesFolder = (b.parentId || null) === currentFolderId;
      
      return matchesSearch && matchesFolder;
    });
    // Calculate items per row dynamically (same as renderGameGrid)
    const calculateItemsPerRow = () => {
      const container = grid.closest('.rbx-bookmarks-section') || grid.parentElement;
      const containerWidth = container?.clientWidth || 1200;
      const itemWidth = 176; // 160px card width + 16px gap
      return Math.max(1, Math.floor(containerWidth / itemWidth));
    };
    
    const itemsPerRow = calculateItemsPerRow();
    const itemsPerPage = itemsPerRow;
    const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
    
    // Ensure current page is within valid range after resize
    if (currentPage > totalPages && totalPages > 0) {
      currentPage = totalPages;
    }
    
  if (totalPages > 1) {
      paginationContainer = document.createElement('div');
      paginationContainer.className = 'rbx-pagination';

      // Previous button
      const prevBtn = document.createElement('button');
      prevBtn.className = 'rbx-pagination-btn';
      prevBtn.disabled = currentPage === 1;
      const prevIcon = document.createElement('span');
      prevIcon.className = 'material-symbols-outlined';
      prevIcon.textContent = 'chevron_left';
      prevIcon.style.fontSize = '18px';
      prevBtn.appendChild(prevIcon);
      prevBtn.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
        updatePagination();
      }
      });
      paginationContainer.appendChild(prevBtn);

      // Page numbers
      const maxVisible = 5;
      let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
      let endPage = Math.min(totalPages, startPage + maxVisible - 1);
      
      if (endPage - startPage < maxVisible - 1) {
        startPage = Math.max(1, endPage - maxVisible + 1);
      }

      if (startPage > 1) {
        const firstBtn = document.createElement('button');
        firstBtn.className = 'rbx-pagination-btn';
        firstBtn.textContent = '1';
        firstBtn.addEventListener('click', () => {
          currentPage = 1;
          renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
          updatePagination();
        });
        paginationContainer.appendChild(firstBtn);
        
        if (startPage > 2) {
          const ellipsis = document.createElement('span');
          ellipsis.textContent = '...';
          ellipsis.style.color = '#b8b9bb';
          ellipsis.style.padding = '0 4px';
          paginationContainer.appendChild(ellipsis);
        }
      }

      for (let i = startPage; i <= endPage; i++) {
        const btn = document.createElement('button');
        btn.className = `rbx-pagination-btn ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i;
      btn.addEventListener('click', () => {
        currentPage = i;
          renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
          updatePagination();
        });
        paginationContainer.appendChild(btn);
      }

      if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
          const ellipsis = document.createElement('span');
          ellipsis.textContent = '...';
          ellipsis.style.color = '#b8b9bb';
          ellipsis.style.padding = '0 4px';
          paginationContainer.appendChild(ellipsis);
        }
        
        const lastBtn = document.createElement('button');
        lastBtn.className = 'rbx-pagination-btn';
        lastBtn.textContent = totalPages;
        lastBtn.addEventListener('click', () => {
          currentPage = totalPages;
          renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
          updatePagination();
        });
        paginationContainer.appendChild(lastBtn);
      }

      // Next button
      const nextBtn = document.createElement('button');
      nextBtn.className = 'rbx-pagination-btn';
      nextBtn.disabled = currentPage === totalPages;
      const nextIcon = document.createElement('span');
      nextIcon.className = 'material-symbols-outlined';
      nextIcon.textContent = 'chevron_right';
      nextIcon.style.fontSize = '18px';
      nextBtn.appendChild(nextIcon);
      nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
          currentPage++;
          renderGameGrid(grid, allBookmarks, currentPage, currentSearch);
          updatePagination();
  }
      });
      paginationContainer.appendChild(nextBtn);

      section.appendChild(paginationContainer);
    }
  }

  renderGameGrid(grid, bookmarks, currentPage, currentSearch);
  updatePagination();

  // Insert into page
  const home = document.querySelector('.game-home-page-container');
  if (home) {
    home.insertBefore(section, home.firstChild);
  } else {
    // Fallback
    const body = document.body;
    const firstContainer = body.querySelector('.container-fluid, .main-content, main, [role="main"]');
    if (firstContainer) {
      firstContainer.insertBefore(section, firstContainer.firstChild);
    } else {
      body.insertBefore(section, body.firstChild);
    }
  }
}

function openCreateFolderModal() {
  const existingModal = document.querySelector('.rbx-note-modal');
  if (existingModal) existingModal.remove();

  const modal = document.createElement('div');
  modal.className = 'rbx-note-modal';
  
  const modalContent = document.createElement('div');
  modalContent.className = 'rbx-note-modal-content';
  
  // Header
  const header = document.createElement('div');
  header.className = 'rbx-note-modal-header';
  
  const title = document.createElement('h3');
  title.className = 'rbx-note-modal-title';
  title.textContent = 'Create Folder';
  
  const closeBtn = document.createElement('button');
  closeBtn.className = 'rbx-note-modal-close';
  const closeIcon = document.createElement('span');
  closeIcon.className = 'material-symbols-outlined';
  closeIcon.textContent = 'close';
  closeBtn.appendChild(closeIcon);
  closeBtn.addEventListener('click', () => closeNoteModal(modal));
  
  header.appendChild(title);
  header.appendChild(closeBtn);

  // Emoji selector
  const emojiSelector = document.createElement('div');
  emojiSelector.className = 'rbx-emoji-selector';
  
  const emojiPreview = document.createElement('div');
  emojiPreview.className = 'rbx-emoji-preview';
  emojiPreview.textContent = '📁';
  let selectedEmoji = null;
  
  const emojiPickerBtn = document.createElement('button');
  emojiPickerBtn.className = 'rbx-emoji-picker-btn';
  emojiPickerBtn.type = 'button';
  const emojiIcon = document.createElement('span');
  emojiIcon.className = 'material-symbols-outlined';
  emojiIcon.textContent = 'mood';
  emojiIcon.style.fontSize = '18px';
  emojiPickerBtn.appendChild(emojiIcon);
  emojiPickerBtn.appendChild(document.createTextNode('Choose Emoji'));
  
  // Use emoji picker from emoji-picker.js module
  emojiPickerBtn.addEventListener('click', () => {
    createEmojiPicker((emoji) => {
      selectedEmoji = emoji;
      emojiPreview.textContent = emoji;
    });
  });
  
  // Emoji picker is now handled by emoji-picker.js module
  
  emojiSelector.appendChild(emojiPreview);
  emojiSelector.appendChild(emojiPickerBtn);

  // Input
  const input = document.createElement('input');
  input.className = 'rbx-search-input';
  input.style.width = '100%';
  input.placeholder = 'Folder Name';
  input.style.marginTop = '16px';
  
  // Actions
  const actions = document.createElement('div');
  actions.className = 'rbx-note-modal-actions';
  actions.style.marginTop = '16px';
  
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'rbx-btn rbx-btn-secondary';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => closeNoteModal(modal));
  
  const createBtn = document.createElement('button');
  createBtn.className = 'rbx-btn';
  createBtn.textContent = 'Create';
  createBtn.addEventListener('click', () => {
    const name = input.value.trim();
    if (name) {
      const newFolder = {
        id: crypto.randomUUID(),
        type: 'folder',
        name: name,
        icon: selectedEmoji || null,
        parentId: currentFolderId,
        createdAt: Date.now()
      };
      
      chrome.storage.local.get(['bookmarkedGames'], (result) => {
        let bookmarks = result.bookmarkedGames || [];
        
        // Ensure we have a valid array
        if (!Array.isArray(bookmarks)) {
          bookmarks = [];
        }
        
        // Filter out any invalid entries - ensure they're valid objects
        bookmarks = bookmarks.filter(b => {
          return b !== null && b !== undefined && typeof b === 'object' && !Array.isArray(b);
        });
        
        // Validate folder data before adding
        if (!newFolder.id || !newFolder.type || !newFolder.name) {
          alert('Error: Invalid folder data. Please try again.');
          console.error('Invalid folder:', newFolder);
          return;
        }
        
        // Add the new folder
        bookmarks.push(newFolder);
        
        chrome.storage.local.set({ bookmarkedGames: bookmarks }, (error) => {
          if (error) {
            console.error('Error saving folder:', error);
            alert('Error saving folder. Please try again.');
            return;
          }
          closeNoteModal(modal);
          loadBookmarks();
        });
      });
    }
  });
  
  actions.appendChild(cancelBtn);
  actions.appendChild(createBtn);
  
  modalContent.appendChild(header);
  modalContent.appendChild(emojiSelector);
  modalContent.appendChild(input);
  modalContent.appendChild(actions);
  modal.appendChild(modalContent);
  
  document.body.appendChild(modal);
  
  setTimeout(() => modal.classList.add('show'), 10);
  setTimeout(() => input.focus(), 100);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeNoteModal(modal);
  });
}

function openNoteModal(game) {
  // Remove existing modal if any
  const existingModal = document.querySelector('.rbx-note-modal');
  if (existingModal) existingModal.remove();

  const modal = document.createElement('div');
  modal.className = 'rbx-note-modal';
  
  const modalContent = document.createElement('div');
  modalContent.className = 'rbx-note-modal-content';
  
  // Header
  const header = document.createElement('div');
  header.className = 'rbx-note-modal-header';
  
  const title = document.createElement('h3');
  title.className = 'rbx-note-modal-title';
  title.textContent = 'Private Notes';
  
  const closeBtn = document.createElement('button');
  closeBtn.className = 'rbx-note-modal-close';
  const closeIcon = document.createElement('span');
  closeIcon.className = 'material-symbols-outlined';
  closeIcon.textContent = 'close';
  closeBtn.appendChild(closeIcon);
  closeBtn.addEventListener('click', () => closeNoteModal(modal));
  
  header.appendChild(title);
  header.appendChild(closeBtn);
  
  // Game name
  const gameName = document.createElement('p');
  gameName.className = 'rbx-note-modal-game-name';
  gameName.textContent = game.name;
  
  // Textarea
  const textarea = document.createElement('textarea');
  textarea.className = 'rbx-note-textarea';
  textarea.placeholder = 'Add a private note about this game...';
  textarea.value = game.note || '';
  
  // Actions
  const actions = document.createElement('div');
  actions.className = 'rbx-note-modal-actions';
  
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'rbx-btn rbx-btn-secondary';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => closeNoteModal(modal));
  
  const saveBtn = document.createElement('button');
  saveBtn.className = 'rbx-btn';
  saveBtn.textContent = 'Save';
  saveBtn.addEventListener('click', () => {
    const noteText = textarea.value.trim();
    chrome.storage.local.get(['bookmarkedGames'], (result) => {
      let bookmarks = result.bookmarkedGames || [];
      const index = bookmarks.findIndex(b => b.url === game.url);
      if (index !== -1) {
        if (noteText) {
          bookmarks[index].note = noteText;
        } else {
          delete bookmarks[index].note;
        }
        chrome.storage.local.set({ bookmarkedGames: bookmarks }, () => {
          closeNoteModal(modal);
          loadBookmarks();
        });
      }
    });
  });
  
  actions.appendChild(cancelBtn);
  actions.appendChild(saveBtn);
  
  modalContent.appendChild(header);
  modalContent.appendChild(gameName);
  modalContent.appendChild(textarea);
  modalContent.appendChild(actions);
  modal.appendChild(modalContent);
  
  document.body.appendChild(modal);
  
  // Show modal with animation
  setTimeout(() => {
    modal.classList.add('show');
  }, 10);
  
  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeNoteModal(modal);
    }
  });
  
  // Close on Escape key
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closeNoteModal(modal);
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
  
  // Focus textarea
  setTimeout(() => textarea.focus(), 100);
}

function closeNoteModal(modal) {
  modal.classList.remove('show');
  setTimeout(() => {
    if (modal.parentNode) {
      modal.parentNode.removeChild(modal);
    }
  }, 150);
}

// Removed fetchGameStats and formatNumber - player/visit count no longer used

function deleteFolder(folderId) {
  chrome.storage.local.get(['bookmarkedGames'], (result) => {
    let bookmarks = result.bookmarkedGames || [];
    
    // Ensure we have a valid array
    if (!Array.isArray(bookmarks)) {
      bookmarks = [];
    }
    
    // Filter out invalid entries
    bookmarks = bookmarks.filter(b => {
      return b !== null && b !== undefined && typeof b === 'object' && !Array.isArray(b);
    });
    
    // Move items from deleted folder to current folder
    bookmarks = bookmarks.map(b => {
      if (!b) return null;
      if (b.parentId === folderId) {
        return {
          ...b,
          parentId: currentFolderId
        };
      }
      return b;
    }).filter(b => b !== null);
    
    // Remove the folder itself
    bookmarks = bookmarks.filter(b => b.id !== folderId);
    
    chrome.storage.local.set({ bookmarkedGames: bookmarks }, (error) => {
      if (error) {
        console.error('Error deleting folder:', error);
        alert('Error deleting folder. Please try again.');
        return;
      }
      loadBookmarks();
    });
  });
}

function loadBookmarks() {
  // Reset folder page when changing folders
  if (currentFolderId === null) {
    currentFolderPage = 1;
  }
  
  chrome.storage.local.get(['bookmarkedGames'], (result) => {
    let bookmarks = result.bookmarkedGames || [];
    
    // Ensure we have a valid array
    if (!Array.isArray(bookmarks)) {
      console.warn('Invalid bookmarks data structure, resetting');
      bookmarks = [];
      chrome.storage.local.set({ bookmarkedGames: [] }, () => {
        allBookmarks = [];
        createBookmarksSection([]);
      });
      return;
    }
    
    // Migration: ensure all bookmarks have IDs and default type/parentId
    let needsUpdate = false;
    bookmarks = bookmarks.map(b => {
      // Skip null/undefined/invalid entries
      if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
      
      // Ensure all entries have required fields
      const hasType = b.type === 'folder' || b.type === 'game';
      const needsId = !b.id;
      const needsType = !hasType;
      
      if (needsId || needsType) {
        needsUpdate = true;
        // Determine type from existing data
        let type = b.type;
        if (!type) {
          // If it has a URL, it's a game. If it has a name but no URL and no createdAt, it might be legacy, assume game.
          // If it has name and createdAt but no URL, it's likely a folder
          type = b.url ? 'game' : (b.name && b.createdAt && !b.url ? 'folder' : 'game');
        }
        
        return {
          ...b,
          id: b.id || crypto.randomUUID(),
          type: type,
          parentId: b.parentId !== undefined ? b.parentId : null
        };
      }
      return b;
    }).filter(b => b !== null && b !== undefined && typeof b === 'object'); // Remove any null/invalid entries

    if (needsUpdate) {
      chrome.storage.local.set({ bookmarkedGames: bookmarks }, (error) => {
        if (error) {
          console.error('Error during migration:', error);
          // Fallback: use empty array if migration fails
          allBookmarks = [];
          createBookmarksSection([]);
          return;
        }
        // Reload after migration
        loadBookmarks();
        return;
      });
      return;
    }

    allBookmarks = bookmarks;
    // Sort: Folders first, then pinned games, then normal games
    allBookmarks.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      if (a.pinned !== b.pinned) return (b.pinned === true) - (a.pinned === true);
      return 0;
    });
    
    createBookmarksSection(allBookmarks);
  });
}

window.addEventListener('pageshow', () => {
  loadBookmarks();
});

loadBookmarks();
