// Export bookmarks
document.getElementById('exportData').addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  try {
    chrome.storage.local.get(['bookmarkedGames'], (result) => {
      try {
        const bookmarks = result.bookmarkedGames || [];
        const dataStr = JSON.stringify(bookmarks, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `roblox-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('Export error:', err);
      }
    });
  } catch (err) {
    console.error('Export error:', err);
  }
});

// Import bookmarks
document.getElementById('importData').addEventListener('click', () => {
  document.getElementById('importFile').click();
});

document.getElementById('importFile').addEventListener('change', (e) => {
  e.preventDefault();
  e.stopPropagation();
  
  const file = e.target.files[0];
  if (!file) {
    e.target.value = '';
    return;
  }
  
  try {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        
        if (!Array.isArray(importedData)) {
          console.error('Invalid file format');
          e.target.value = '';
          return;
        }
        
        // Validate imported data
        const validBookmarks = importedData.filter(b => {
          return b && typeof b === 'object' && !Array.isArray(b) && (b.name || b.url);
        });
        
        if (validBookmarks.length === 0) {
          console.error('No valid bookmarks found');
          e.target.value = '';
          return;
        }
        
        // Import silently without confirmation
        chrome.storage.local.get(['bookmarkedGames'], (result) => {
          try {
            let existingBookmarks = result.bookmarkedGames || [];
            if (!Array.isArray(existingBookmarks)) {
              existingBookmarks = [];
            }
            
            // Merge imported bookmarks with existing ones
            const mergedBookmarks = [...existingBookmarks];
            
            validBookmarks.forEach(imported => {
              // Check for duplicates by URL or ID
              const isDuplicate = mergedBookmarks.some(existing => {
                if (imported.id && existing.id) {
                  return imported.id === existing.id;
                }
                if (imported.url && existing.url) {
                  return imported.url === existing.url;
                }
                return false;
              });
              
              if (!isDuplicate) {
                // Ensure imported items have required fields
                if (!imported.id) {
                  imported.id = crypto.randomUUID();
                }
                if (!imported.type) {
                  imported.type = imported.url ? 'game' : 'folder';
                }
                mergedBookmarks.push(imported);
              }
            });
            
            chrome.storage.local.set({ bookmarkedGames: mergedBookmarks }, (error) => {
              if (error) {
                console.error('Error importing bookmarks:', error);
                e.target.value = '';
              } else {
                // Show notification
                const notification = document.getElementById('importNotification');
                if (notification) {
                  notification.classList.add('show');
                  // Hide after 8 seconds
                  setTimeout(() => {
                    notification.classList.remove('show');
                  }, 8000);
                }
                e.target.value = '';
              }
            });
          } catch (err) {
            console.error('Error processing import:', err);
            e.target.value = '';
          }
        });
      } catch (error) {
        console.error('Error parsing import file:', error);
        e.target.value = '';
      }
    };
    
    reader.onerror = () => {
      console.error('Error reading file');
      e.target.value = '';
    };
    
    reader.readAsText(file);
  } catch (err) {
    console.error('Import error:', err);
    e.target.value = '';
  }
});

// Delete all games
document.getElementById('deleteAllGames').addEventListener('click', () => {
  if (confirm('Are you sure you want to delete ALL bookmarked games?\n\nThis will permanently remove all games and cannot be undone.')) {
    try {
      chrome.storage.local.get(['bookmarkedGames'], (result) => {
        try {
          let bookmarks = result.bookmarkedGames || [];
          
          // Ensure we have a valid array
          if (!Array.isArray(bookmarks)) {
            bookmarks = [];
          }
          
          // Only delete games, keep folders - filter out invalid entries
          bookmarks = bookmarks.filter(b => {
            return b !== null && b !== undefined && typeof b === 'object' && !Array.isArray(b) && b.type === 'folder';
          });
          
          chrome.storage.local.set({ bookmarkedGames: bookmarks }, (error) => {
            if (error) {
              console.error('Error deleting games:', error);
              alert('Error deleting games. Please try again.');
              return;
            }
            alert('All games deleted successfully!');
            // Don't reload tabs - let user refresh manually if needed
            // This prevents browser restart issues
          });
        } catch (error) {
          console.error('Error processing delete all games:', error);
          alert('Error processing deletion. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error deleting all games:', error);
      alert('Error deleting games. Please try again.');
    }
  }
});

// Delete all folders
document.getElementById('deleteAllFolders').addEventListener('click', () => {
  if (confirm('Are you sure you want to delete ALL folders?\n\nGames inside folders will be moved to root level.')) {
    try {
      chrome.storage.local.get(['bookmarkedGames'], (result) => {
        try {
          let bookmarks = result.bookmarkedGames || [];
          
          // Ensure we have a valid array
          if (!Array.isArray(bookmarks)) {
            bookmarks = [];
          }
          
          // Filter out invalid entries
          bookmarks = bookmarks.filter(b => {
            return b !== null && b !== undefined && typeof b === 'object' && !Array.isArray(b);
          });
          
          // Filter out folders and move games to root
          bookmarks = bookmarks.map(b => {
            if (!b || typeof b !== 'object') return null;
            if (b.type === 'folder') {
              return null; // Remove folder
            }
            // Move all games to root
            return { ...b, parentId: null };
          }).filter(b => b !== null && b !== undefined);
          
          chrome.storage.local.set({ bookmarkedGames: bookmarks }, (error) => {
            if (error) {
              console.error('Error deleting folders:', error);
              alert('Error deleting folders. Please try again.');
              return;
            }
            alert('All folders deleted successfully!');
            // Don't reload tabs - let user refresh manually if needed
            // This prevents browser restart issues
          });
        } catch (error) {
          console.error('Error processing delete all folders:', error);
          alert('Error processing deletion. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error deleting all folders:', error);
      alert('Error deleting folders. Please try again.');
    }
  }
});
