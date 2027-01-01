// Emoji picker UI component
// This file handles the emoji picker modal and UI

function createEmojiPicker(selectedEmojiCallback) {
  const modal = document.createElement('div');
  modal.className = 'rbx-emoji-picker-modal';
  
  const modalContent = document.createElement('div');
  modalContent.className = 'rbx-emoji-picker-modal-content';
  
  // Header
  const header = document.createElement('div');
  header.className = 'rbx-emoji-picker-header';
  
  const title = document.createElement('h3');
  title.className = 'rbx-emoji-picker-title';
  title.textContent = 'Choose Emoji';
  
  const closeBtn = document.createElement('button');
  closeBtn.className = 'rbx-emoji-picker-close';
  closeBtn.innerHTML = '<span class="material-symbols-outlined">close</span>';
  closeBtn.addEventListener('click', () => closePicker());
  
  header.appendChild(title);
  header.appendChild(closeBtn);
  
  // Search
  const searchWrapper = document.createElement('div');
  searchWrapper.className = 'rbx-emoji-picker-search-wrapper';
  
  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'rbx-emoji-picker-search';
  searchInput.placeholder = 'Search emojis... (e.g., fruit, cat, heart)';
  
  const searchIcon = document.createElement('span');
  searchIcon.className = 'material-symbols-outlined rbx-emoji-search-icon';
  searchIcon.textContent = 'search';
  searchWrapper.appendChild(searchIcon);
  searchWrapper.appendChild(searchInput);
  
  // Emoji grid
  const emojiGrid = document.createElement('div');
  emojiGrid.className = 'rbx-emoji-picker-grid';
  
  let searchTimeout;
  const renderEmojis = (emojis) => {
    emojiGrid.innerHTML = '';
    
    if (emojis.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.className = 'rbx-emoji-picker-empty';
      emptyMsg.textContent = 'No emojis found';
      emojiGrid.appendChild(emptyMsg);
      return;
    }
    
    emojis.forEach(emoji => {
      const emojiItem = document.createElement('div');
      emojiItem.className = 'rbx-emoji-picker-item';
      emojiItem.textContent = emoji;
      const keywords = getEmojiKeywords(emoji);
      emojiItem.title = keywords.length > 0 ? keywords.join(', ') : emoji;
      
      emojiItem.addEventListener('click', () => {
        selectedEmojiCallback(emoji);
        closePicker();
      });
      
      emojiGrid.appendChild(emojiItem);
    });
  };
  
  // Initial render
  renderEmojis(getAllEmojis());
  
  // Search functionality
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      const term = e.target.value.trim();
      const filtered = searchEmojis(term);
      renderEmojis(filtered);
    }, 150);
  });
  
  modalContent.appendChild(header);
  modalContent.appendChild(searchWrapper);
  modalContent.appendChild(emojiGrid);
  modal.appendChild(modalContent);
  
  const closePicker = () => {
    modal.classList.remove('show');
    setTimeout(() => {
      if (modal.parentNode) {
        modal.parentNode.removeChild(modal);
      }
    }, 200);
  };
  
  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closePicker();
    }
  });
  
  // Close on Escape key
  const escapeHandler = (e) => {
    if (e.key === 'Escape') {
      closePicker();
      document.removeEventListener('keydown', escapeHandler);
    }
  };
  document.addEventListener('keydown', escapeHandler);
  
  document.body.appendChild(modal);
  
  // Show with animation
  setTimeout(() => {
    modal.classList.add('show');
    searchInput.focus();
  }, 10);
  
  return modal;
}

