import { eventBus } from './EventBus.js';

export class Editor {
    constructor() {
        this.element = document.getElementById('text-editor');
        this.currentFile = null;
        this.isModified = false;
        this.content = '';
        
        this.initializeEventListeners();
        this.setupAutoSave();
    }

    initializeEventListeners() {
        this.element.addEventListener('input', (e) => {
            this.handleInput(e);
        });

        this.element.addEventListener('selectionchange', () => {
            this.handleSelectionChange();
        });

        this.element.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });

        this.element.addEventListener('focus', () => {
            eventBus.emit('editor:focus');
        });

        this.element.addEventListener('blur', () => {
            eventBus.emit('editor:blur');
        });
    }

    handleInput(e) {
        this.content = this.element.value;
        this.isModified = true;
        
        eventBus.emit('editor:input', {
            content: this.content,
            isModified: this.isModified
        });

        eventBus.emit('editor:cursor-update', this.getCursorInfo());
    }

    handleSelectionChange() {
        const selection = this.getSelection();
        eventBus.emit('editor:selection-change', selection);
    }

    handleKeyDown(e) {
        eventBus.emit('editor:keydown', {
            event: e,
            selection: this.getSelection(),
            content: this.content
        });
    }

    getSelection() {
        const start = this.element.selectionStart;
        const end = this.element.selectionEnd;
        const selectedText = this.content.substring(start, end);
        
        return {
            start,
            end,
            text: selectedText,
            hasSelection: start !== end
        };
    }

    setSelection(start, end) {
        this.element.setSelectionRange(start, end);
        this.element.focus();
    }

    replaceSelection(newText) {
        const selection = this.getSelection();
        const before = this.content.substring(0, selection.start);
        const after = this.content.substring(selection.end);
        
        this.content = before + newText + after;
        this.element.value = this.content;
        
        const newCursorPos = selection.start + newText.length;
        this.setSelection(newCursorPos, newCursorPos);
        
        this.isModified = true;
        eventBus.emit('editor:content-replaced', {
            oldText: selection.text,
            newText,
            position: selection.start
        });
    }

    insertAtCursor(text) {
        const selection = this.getSelection();
        this.replaceSelection(text);
    }

    getCursorInfo() {
        const position = this.element.selectionStart;
        const lines = this.content.substring(0, position).split('\n');
        const line = lines.length;
        const column = lines[lines.length - 1].length + 1;
        
        return {
            position,
            line,
            column,
            totalLines: this.content.split('\n').length,
            wordCount: this.content.trim() ? this.content.trim().split(/\s+/).length : 0
        };
    }

    getCurrentParagraph() {
        const selection = this.getSelection();
        const content = this.content;
        
        let start = selection.start;
        let end = selection.end;
        
        while (start > 0 && content[start - 1] !== '\n') start--;
        while (end < content.length && content[end] !== '\n') end++;
        
        const paragraphStart = start;
        const paragraphEnd = end;
        const paragraphText = content.substring(paragraphStart, paragraphEnd);
        
        return {
            text: paragraphText,
            start: paragraphStart,
            end: paragraphEnd
        };
    }

    setContent(content) {
        this.content = content;
        this.element.value = content;
        this.isModified = false;
        eventBus.emit('editor:content-set', { content });
    }

    getContent() {
        return this.content;
    }

    focus() {
        this.element.focus();
    }

    setupAutoSave() {
        setInterval(() => {
            if (this.isModified && this.currentFile) {
                eventBus.emit('file:auto-save-request', {
                    content: this.content,
                    file: this.currentFile
                });
            }
        }, 30000); // Auto-save every 30 seconds
    }
}