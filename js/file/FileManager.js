import { eventBus } from '../core/EventBus.js';

export class FileManager {
    constructor() {
        this.fileInput = document.getElementById('file-input');
        this.currentFile = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // File operation buttons
        document.getElementById('new-file').addEventListener('click', () => {
            this.newFile();
        });

        document.getElementById('open-file').addEventListener('click', () => {
            this.openFile();
        });

        document.getElementById('save-file').addEventListener('click', () => {
            this.saveFile();
        });

        // File input change
        this.fileInput.addEventListener('change', (e) => {
            this.handleFileSelection(e);
        });

        // Event bus listeners
        eventBus.on('file:new', () => this.newFile());
        eventBus.on('file:open', () => this.openFile());
        eventBus.on('file:save', () => this.saveFile());
        eventBus.on('file:auto-save-request', ({ content, file }) => {
            this.autoSave(content, file);
        });
    }

    newFile() {
        if (this.hasUnsavedChanges()) {
            const confirmDiscard = confirm('You have unsaved changes. Do you want to discard them?');
            if (!confirmDiscard) return;
        }

        this.currentFile = null;
        const editor = window.app.editor;
        editor.setContent('');
        
        eventBus.emit('file:opened', {
            fileName: 'Untitled',
            content: '',
            file: null
        });
    }

    openFile() {
        if (this.hasUnsavedChanges()) {
            const confirmDiscard = confirm('You have unsaved changes. Do you want to discard them?');
            if (!confirmDiscard) return;
        }

        this.fileInput.click();
    }

    async handleFileSelection(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const content = await this.readFile(file);
            const editor = window.app.editor;
            
            editor.setContent(content);
            this.currentFile = {
                name: file.name,
                handle: file,
                lastModified: file.lastModified
            };

            eventBus.emit('file:opened', {
                fileName: file.name,
                content,
                file: this.currentFile
            });

            // Clear the input for next use
            this.fileInput.value = '';
            
        } catch (error) {
            console.error('Error reading file:', error);
            alert('Error reading file: ' + error.message);
        }
    }

    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                resolve(e.target.result);
            };
            
            reader.onerror = () => {
                reject(new Error('Failed to read file'));
            };
            
            reader.readAsText(file);
        });
    }

    saveFile() {
        const editor = window.app.editor;
        const content = editor.getContent();
        
        if (this.currentFile) {
            this.saveToExistingFile(content);
        } else {
            this.saveAsNewFile(content);
        }
    }

    saveAsNewFile(content) {
        const fileName = prompt('Save as:', 'untitled.txt');
        if (!fileName) return;

        this.downloadFile(content, fileName);
        
        this.currentFile = {
            name: fileName,
            handle: null,
            lastModified: Date.now()
        };

        eventBus.emit('file:saved', {
            fileName,
            content,
            file: this.currentFile
        });

        eventBus.emit('file:opened', {
            fileName,
            content,
            file: this.currentFile
        });
    }

    saveToExistingFile(content) {
        // For now, download as new file (could be enhanced with File System Access API)
        this.downloadFile(content, this.currentFile.name);
        
        eventBus.emit('file:saved', {
            fileName: this.currentFile.name,
            content,
            file: this.currentFile
        });
    }

    downloadFile(content, fileName) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
    }

    autoSave(content, file) {
        if (!file || !file.name) return;
        
        // Simple auto-save to localStorage
        const autoSaveKey = `autosave_${file.name}_${Date.now()}`;
        localStorage.setItem(autoSaveKey, content);
        
        // Keep only the 5 most recent auto-saves per file
        this.cleanupAutoSaves(file.name);
        
        eventBus.emit('file:auto-saved', {
            fileName: file.name,
            timestamp: Date.now()
        });
    }

    cleanupAutoSaves(fileName) {
        const keys = Object.keys(localStorage)
            .filter(key => key.startsWith(`autosave_${fileName}_`))
            .sort((a, b) => {
                const timeA = parseInt(a.split('_').pop());
                const timeB = parseInt(b.split('_').pop());
                return timeB - timeA; // Most recent first
            });

        // Remove all but the 5 most recent
        keys.slice(5).forEach(key => {
            localStorage.removeItem(key);
        });
    }

    hasUnsavedChanges() {
        const editor = window.app.editor;
        return editor.isModified;
    }

    getCurrentFile() {
        return this.currentFile;
    }
}