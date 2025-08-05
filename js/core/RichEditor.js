import { eventBus } from './EventBus.js';

export class RichEditor {
    constructor() {
        this.editor = null;
        this.currentSelection = null;
        this.isUpdating = false;
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        this.editor = document.getElementById('rich-editor');
        this.charCountEl = document.getElementById('char-count');
        this.wordCountEl = document.getElementById('word-count');
        
        // Toolbar buttons
        this.headingSelect = document.getElementById('heading-select');
        this.boldBtn = document.getElementById('bold-btn');
        this.italicBtn = document.getElementById('italic-btn');
        this.underlineBtn = document.getElementById('underline-btn');
        this.strikethroughBtn = document.getElementById('strikethrough-btn');
        this.bulletListBtn = document.getElementById('bullet-list-btn');
        this.numberedListBtn = document.getElementById('numbered-list-btn');
        this.linkBtn = document.getElementById('link-btn');

        this.setupToolbar();
        this.setupEditor();
    }

    setupEditor() {
        if (!this.editor) return;

        // Editor events
        this.editor.addEventListener('input', () => this.handleInput());
        this.editor.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.editor.addEventListener('paste', (e) => this.handlePaste(e));
        
        // Selection events - use mouseup and keyup to catch selection changes
        this.editor.addEventListener('mouseup', () => this.handleSelectionChange());
        this.editor.addEventListener('keyup', () => this.handleSelectionChange());
        
        // Focus and blur events
        this.editor.addEventListener('focus', () => {
            eventBus.emit('editor:focus');
        });
        
        this.editor.addEventListener('blur', () => {
            eventBus.emit('editor:blur');
        });

        // Set initial placeholder behavior
        this.updatePlaceholder();
    }

    setupToolbar() {
        // Heading selector
        this.headingSelect.addEventListener('change', () => {
            this.formatText('formatBlock', this.headingSelect.value);
        });

        // Basic formatting
        this.boldBtn.addEventListener('click', () => this.formatText('bold'));
        this.italicBtn.addEventListener('click', () => this.formatText('italic'));
        this.underlineBtn.addEventListener('click', () => this.formatText('underline'));
        this.strikethroughBtn.addEventListener('click', () => this.formatText('strikeThrough'));

        // Lists
        this.bulletListBtn.addEventListener('click', () => this.formatText('insertUnorderedList'));
        this.numberedListBtn.addEventListener('click', () => this.formatText('insertOrderedList'));

        // Link
        this.linkBtn.addEventListener('click', () => this.insertLink());
    }

    setupEventListeners() {
        eventBus.on('document:selected', ({ document }) => {
            this.loadContent(document.content);
        });

        // Diff application events
        eventBus.on('editor:apply-diff', ({ originalText, newText }) => {
            this.applyDiff(originalText, newText);
        });

        // Global selection change listener for the document
        document.addEventListener('selectionchange', () => {
            if (this.editor && this.editor.contains(document.getSelection().anchorNode)) {
                this.handleSelectionChange();
            }
        });
    }

    handleInput() {
        if (this.isUpdating) return;

        const content = this.getContent();
        this.updateCounts(content);
        this.updatePlaceholder();
        
        // Emit content change with debouncing
        this.debounceContentChange(content);
    }

    debounceContentChange(content) {
        clearTimeout(this.contentChangeTimeout);
        this.contentChangeTimeout = setTimeout(() => {
            eventBus.emit('editor:content-changed', { content });
        }, 300);
    }

    handleSelectionChange() {
        const selection = window.getSelection();
        this.currentSelection = {
            text: selection.toString(),
            range: selection.rangeCount > 0 ? selection.getRangeAt(0) : null
        };

        eventBus.emit('editor:selection-changed', {
            selectedText: this.currentSelection.text,
            hasSelection: this.currentSelection.text.length > 0
        });

        this.updateToolbarState();
    }

    handleKeyDown(e) {
        // Handle tab key for indentation
        if (e.key === 'Tab') {
            e.preventDefault();
            document.execCommand('insertText', false, '    ');
        }
        
        // Handle keyboard shortcuts for formatting
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'b':
                    e.preventDefault();
                    this.formatText('bold');
                    break;
                case 'i':
                    e.preventDefault();
                    this.formatText('italic');
                    break;
                case 'u':
                    e.preventDefault();
                    this.formatText('underline');
                    break;
            }
        }
    }

    handlePaste(e) {
        e.preventDefault();
        
        // Get plain text from clipboard
        const text = e.clipboardData.getData('text/plain');
        
        // Insert as plain text to avoid unwanted formatting
        document.execCommand('insertText', false, text);
    }

    formatText(command, value = null) {
        this.editor.focus();
        document.execCommand(command, false, value);
        this.handleInput();
    }

    insertLink() {
        const selectedText = this.currentSelection?.text || '';
        const url = prompt('Entrez l\'URL:', 'https://');
        
        if (url && url !== 'https://') {
            if (selectedText) {
                document.execCommand('createLink', false, url);
            } else {
                const linkText = prompt('Texte du lien:', url);
                if (linkText) {
                    document.execCommand('insertHTML', false, `<a href="${url}">${linkText}</a>`);
                }
            }
            this.handleInput();
        }
    }

    updateToolbarState() {
        // Update toolbar button states based on current selection
        if (!this.editor) return;

        try {
            this.boldBtn.classList.toggle('active', document.queryCommandState('bold'));
            this.italicBtn.classList.toggle('active', document.queryCommandState('italic'));
            this.underlineBtn.classList.toggle('active', document.queryCommandState('underline'));
            this.strikethroughBtn.classList.toggle('active', document.queryCommandState('strikeThrough'));
        } catch (e) {
            // Ignore errors from queryCommandState
        }
    }

    updatePlaceholder() {
        if (!this.editor) return;
        
        const isEmpty = this.editor.textContent.trim().length === 0;
        this.editor.classList.toggle('empty', isEmpty);
    }

    updateCounts(content) {
        if (!this.charCountEl || !this.wordCountEl) return;

        const plainText = this.getPlainText(content);
        const charCount = plainText.length;
        const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

        this.charCountEl.textContent = `${charCount} caractères`;
        this.wordCountEl.textContent = `${wordCount} mots`;
    }

    getContent() {
        return this.editor ? this.editor.innerHTML : '';
    }

    getPlainText(htmlContent = null) {
        const content = htmlContent || this.getContent();
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    setContent(content) {
        if (!this.editor) return;
        
        this.isUpdating = true;
        this.editor.innerHTML = content;
        this.updateCounts(content);
        this.updatePlaceholder();
        this.isUpdating = false;
    }

    loadContent(content) {
        this.setContent(content || '');
    }

    getSelectedText() {
        // Get the current selection in real-time
        const selection = window.getSelection();
        if (selection.rangeCount > 0 && this.editor && this.editor.contains(selection.anchorNode)) {
            return selection.toString();
        }
        return this.currentSelection?.text || '';
    }

    replaceSelection(newText) {
        if (!this.currentSelection?.range) return;

        const range = this.currentSelection.range;
        range.deleteContents();
        range.insertNode(document.createTextNode(newText));
        
        // Clear selection and update
        window.getSelection().removeAllRanges();
        this.handleInput();
    }

    insertAtCursor(text) {
        this.editor.focus();
        document.execCommand('insertText', false, text);
        this.handleInput();
    }

    replaceAllContent(newContent) {
        this.setContent(newContent);
        eventBus.emit('editor:content-changed', { content: newContent });
    }

    appendContent(content) {
        if (!this.editor) return;
        
        const currentContent = this.getContent();
        const newContent = currentContent + (currentContent ? '\n\n' : '') + content;
        this.setContent(newContent);
        eventBus.emit('editor:content-changed', { content: newContent });
        
        // Scroll to end
        this.editor.scrollTop = this.editor.scrollHeight;
    }

    focus() {
        if (this.editor) {
            this.editor.focus();
        }
    }

    getWordCount() {
        const plainText = this.getPlainText();
        return plainText.trim() ? plainText.trim().split(/\s+/).length : 0;
    }

    getCharCount() {
        return this.getPlainText().length;
    }

    applyDiff(originalText, newText) {
        const currentContent = this.getPlainText();
        
        // If we have selected text, replace just that selection
        if (originalText && currentContent.includes(originalText)) {
            const updatedContent = currentContent.replace(originalText, newText);
            this.setContent(this.convertTextToHTML(updatedContent));
        } else {
            // Otherwise, replace the entire content
            this.setContent(this.convertTextToHTML(newText));
        }
        
        // Trigger content change event
        eventBus.emit('editor:content-changed', { content: this.getContent() });
    }

    convertTextToHTML(text) {
        // Convert plain text to HTML with basic formatting
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>')
            .replace(/^/, '<p>')
            .replace(/$/, '</p>');
    }
}