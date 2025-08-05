import { eventBus } from '../core/EventBus.js';

export class StatusBar {
    constructor() {
        this.cursorElement = document.getElementById('cursor-position');
        this.wordCountElement = document.getElementById('word-count');
        this.aiStatusElement = document.getElementById('ai-status-indicator');
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        eventBus.on('editor:cursor-update', (cursorInfo) => {
            this.updateCursor(cursorInfo);
        });

        eventBus.on('editor:input', ({ content, isModified }) => {
            this.updateWordCount(content);
            this.updateModifiedStatus(isModified);
        });

        eventBus.on('ai:status-change', ({ ready, provider }) => {
            this.updateAIStatus(ready, provider);
        });

        eventBus.on('ai:working', () => {
            this.setAIStatus('working', 'AI Working...');
        });

        eventBus.on('ai:ready', () => {
            this.setAIStatus('ready', 'AI Ready');
        });

        eventBus.on('ai:error', ({ error }) => {
            this.setAIStatus('error', 'AI Error');
        });

        eventBus.on('file:opened', ({ fileName }) => {
            this.updateFileName(fileName);
        });

        eventBus.on('file:saved', () => {
            this.updateModifiedStatus(false);
        });
    }

    updateCursor(cursorInfo) {
        if (cursorInfo) {
            this.cursorElement.textContent = `Line ${cursorInfo.line}, Column ${cursorInfo.column}`;
        }
    }

    updateWordCount(content) {
        const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
        this.wordCountElement.textContent = `${wordCount} words`;
    }

    updateModifiedStatus(isModified) {
        const fileNameElement = document.getElementById('file-name');
        if (fileNameElement) {
            const fileName = fileNameElement.textContent.replace(' •', '');
            fileNameElement.textContent = isModified ? fileName + ' •' : fileName;
        }
    }

    updateFileName(fileName) {
        const fileNameElement = document.getElementById('file-name');
        if (fileNameElement) {
            fileNameElement.textContent = fileName;
        }
    }

    updateAIStatus(ready, provider) {
        if (ready) {
            this.setAIStatus('ready', `AI Ready (${provider})`);
        } else {
            this.setAIStatus('not-ready', 'AI Setup Required');
        }
    }

    setAIStatus(status, text) {
        this.aiStatusElement.className = `ai-status ai-${status}`;
        this.aiStatusElement.textContent = text;
    }
}