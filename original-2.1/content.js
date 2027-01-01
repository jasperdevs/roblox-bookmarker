// Add Material Icons
const materialIcons = document.createElement('link');
materialIcons.rel = 'stylesheet';
materialIcons.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200';
document.head.appendChild(materialIcons);

// Inject Roblox-style CSS - Minimal flat design
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  .rbx-bookmark-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 12px;
    padding: 8px 16px;
    background: #335fff;
    color: #ffffff;
    border: none;
    border-radius: 6px;
    font-family: "Gotham SSm A", "Gotham SSm B", "Segoe UI", sans-serif;
    font-weight: 500;
    font-size: 14px;
    cursor: pointer;
    transition: background-color 0.15s ease, opacity 0.15s ease;
  }
  
  .rbx-bookmark-btn:hover {
    background: #4a6fff;
  }
  
  .rbx-bookmark-btn:active {
    opacity: 0.85;
  }
  
  .rbx-bookmark-btn.bookmarked {
    background: #335fff;
  }
  
  .rbx-bookmark-btn.bookmarked:hover {
    background: #4a6fff;
  }
  
  .rbx-bookmark-btn .material-symbols-outlined {
    font-size: 16px;
    font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  }
  
  .rbx-bookmark-btn.bookmarked .material-symbols-outlined {
    font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
  }
`;
document.head.appendChild(styleSheet);

window.addEventListener('load', () => {
  const gameTitleElement = document.querySelector('.game-title-container h1, .game-name');
  const placeIdElement = document.querySelector('[data-place-id]');
  const universeIdElement = document.querySelector('[data-universe-id]');

  if (gameTitleElement && placeIdElement && universeIdElement) {
    const gameName = gameTitleElement.innerText.trim();
    const gameUrl = window.location.href;
    const placeId = placeIdElement.getAttribute('data-place-id');
    const universeId = universeIdElement.getAttribute('data-universe-id');

    const button = document.createElement('button');
    button.className = 'rbx-bookmark-btn';
    
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined';
    icon.textContent = 'bookmark';
    
    const text = document.createElement('span');
    text.textContent = 'Bookmark';
    
    button.appendChild(icon);
    button.appendChild(text);

    chrome.storage.local.get(['bookmarkedGames'], (result) => {
      const bookmarks = result.bookmarkedGames || [];
      const index = bookmarks.findIndex(b => b.url === gameUrl);
      const isBookmarked = index !== -1;

      updateButtonState(button, isBookmarked);

      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        chrome.storage.local.get(['bookmarkedGames'], (result) => {
          let updated = result.bookmarkedGames || [];
          const index = updated.findIndex(b => b.url === gameUrl);

          if (index !== -1) {
            updated.splice(index, 1);
            updateButtonState(button, false);
          } else {
            updated.push({ name: gameName, url: gameUrl, placeId, universeId });
            updateButtonState(button, true);
          }

          chrome.storage.local.set({ bookmarkedGames: updated });
        });
      });

      const container = gameTitleElement.closest('.game-title-container') || gameTitleElement.parentElement;
      if (container) {
        container.appendChild(button);
      }
    });
  }
});

function updateButtonState(button, isBookmarked) {
  const icon = button.querySelector('.material-symbols-outlined');
  const text = button.querySelector('span:last-child');
  
  if (isBookmarked) {
    button.classList.add('bookmarked');
    icon.textContent = 'bookmark';
    text.textContent = 'Bookmarked';
  } else {
    button.classList.remove('bookmarked');
    icon.textContent = 'bookmark_border';
    text.textContent = 'Bookmark';
  }
}
  