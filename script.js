// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const errorMessage = document.getElementById('errorMessage');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const fileName = document.getElementById('fileName');
const gallery = document.getElementById('gallery');
const gallerySection = document.getElementById('gallerySection');
const clearAllBtn = document.getElementById('clearAllBtn');

// Allowed file types
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

// Initialize - Load images from localStorage
document.addEventListener('DOMContentLoaded', loadImagesFromStorage);

// ==================== Drag and Drop Events ====================

// Prevent default drag behaviors
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
    document.body.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

// Highlight drop zone when dragging over
['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
        dropZone.classList.add('drag-over');
    }, false);
});

// Remove highlight when leaving or dropping
['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
        dropZone.classList.remove('drag-over');
    }, false);
});

// Handle dropped files
dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    handleFiles(files);
}, false);

// Handle file input change
fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    handleFiles(files);
    // Reset input so same file can be selected again
    fileInput.value = '';
});

// Click on drop zone to open file dialog
dropZone.addEventListener('click', (e) => {
    // Prevent double-triggering when clicking on the label or input
    if (e.target === fileInput || e.target.closest('.browse-btn')) {
        return;
    }
    fileInput.click();
});

// Clear all button
clearAllBtn.addEventListener('click', clearAllImages);

// ==================== File Handling ====================

function handleFiles(files) {
    if (files.length === 0) return;
    
    // Process each file
    [...files].forEach(file => {
        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
            showError(`❌ "${file.name}" is not allowed. Only JPG, PNG, and GIF images are accepted.`);
            return;
        }
        
        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            showError(`❌ "${file.name}" is too large. Maximum file size is 5MB.`);
            return;
        }
        
        // Hide any previous error
        hideError();
        
        // Process valid file
        uploadFile(file);
    });
}

// ==================== Upload Simulation ====================

function uploadFile(file) {
    // Show progress container
    progressContainer.classList.add('show');
    fileName.textContent = `Uploading: ${file.name}`;
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';
    
    let progress = 0;
    
    // Simulate upload progress with setTimeout
    const uploadInterval = setInterval(() => {
        // Random increment between 5 and 15
        progress += Math.floor(Math.random() * 11) + 5;
        
        if (progress >= 100) {
            progress = 100;
            clearInterval(uploadInterval);
            
            // Update progress UI
            progressFill.style.width = '100%';
            progressPercent.textContent = '100%';
            fileName.textContent = `✅ ${file.name} uploaded successfully!`;
            
            // Read and display the image
            readAndDisplayImage(file);
            
            // Hide progress after a delay
            setTimeout(() => {
                progressContainer.classList.remove('show');
            }, 1500);
        } else {
            progressFill.style.width = `${progress}%`;
            progressPercent.textContent = `${progress}%`;
        }
    }, 100); // Update every 100ms
}

// ==================== FileReader API for Preview ====================

function readAndDisplayImage(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const imageData = {
            name: file.name,
            data: e.target.result,
            id: Date.now() + Math.random().toString(36).substr(2, 9)
        };
        
        // Add to gallery
        addImageToGallery(imageData);
        
        // Save to localStorage
        saveImageToStorage(imageData);
    };
    
    reader.onerror = function() {
        showError('❌ Error reading file. Please try again.');
    };
    
    // Read file as base64 data URL
    reader.readAsDataURL(file);
}

// ==================== Gallery Management ====================

function addImageToGallery(imageData) {
    // Show gallery section
    gallerySection.classList.add('show');
    
    // Create gallery item
    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.dataset.id = imageData.id;
    
    item.innerHTML = `
        <img src="${imageData.data}" alt="${imageData.name}">
        <button class="delete-btn" title="Delete image">🗑️</button>
        <div class="image-name">${imageData.name}</div>
    `;
    
    // Add delete functionality
    const deleteBtn = item.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteImage(imageData.id);
    });
    
    // Add to gallery (prepend to show newest first)
    gallery.insertBefore(item, gallery.firstChild);
}

function deleteImage(id) {
    // Remove from DOM
    const item = gallery.querySelector(`[data-id="${id}"]`);
    if (item) {
        item.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => {
            item.remove();
            updateGalleryVisibility();
        }, 300);
    }
    
    // Remove from localStorage
    removeImageFromStorage(id);
}

function clearAllImages() {
    // Animate all items
    const items = gallery.querySelectorAll('.gallery-item');
    items.forEach((item, index) => {
        setTimeout(() => {
            item.style.animation = 'fadeOut 0.3s ease forwards';
        }, index * 50);
    });
    
    // Clear after animation
    setTimeout(() => {
        gallery.innerHTML = '';
        gallerySection.classList.remove('show');
        localStorage.removeItem('uploadedImages');
    }, items.length * 50 + 300);
}

function updateGalleryVisibility() {
    if (gallery.children.length === 0) {
        gallerySection.classList.remove('show');
    }
}

// Add fadeOut animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0; transform: scale(0.8); }
    }
`;
document.head.appendChild(style);

// ==================== LocalStorage Functions ====================

function saveImageToStorage(imageData) {
    try {
        let images = getImagesFromStorage();
        images.unshift(imageData); // Add to beginning
        
        // Limit storage (keep last 20 images to prevent quota exceeded)
        if (images.length > 20) {
            images = images.slice(0, 20);
        }
        
        localStorage.setItem('uploadedImages', JSON.stringify(images));
    } catch (e) {
        if (e.name === 'QuotaExceededError') {
            showError('⚠️ Storage is full. Some images may not be saved.');
        }
        console.error('Error saving to localStorage:', e);
    }
}

function getImagesFromStorage() {
    try {
        const stored = localStorage.getItem('uploadedImages');
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error('Error reading from localStorage:', e);
        return [];
    }
}

function removeImageFromStorage(id) {
    let images = getImagesFromStorage();
    images = images.filter(img => img.id !== id);
    localStorage.setItem('uploadedImages', JSON.stringify(images));
}

function loadImagesFromStorage() {
    const images = getImagesFromStorage();
    
    if (images.length > 0) {
        gallerySection.classList.add('show');
        images.forEach(imageData => {
            addImageToGallery(imageData);
        });
    }
}

// ==================== Error Handling ====================

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    
    // Auto-hide after 5 seconds
    setTimeout(hideError, 5000);
}

function hideError() {
    errorMessage.classList.remove('show');
}
