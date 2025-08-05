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
        
        // Convert text to HTML with proper formatting
        const htmlContent = this.convertTextToHTML(newText);
        
        // Create a document fragment to insert properly formatted HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        // Insert all nodes from the temp div
        while (tempDiv.firstChild) {
            range.insertNode(tempDiv.firstChild);
        }
        
        // Clear selection and update
        window.getSelection().removeAllRanges();
        this.handleInput();
    }

    insertAtCursor(text) {
        this.editor.focus();
        
        // Convert text to HTML with proper formatting
        const htmlContent = this.convertTextToHTML(text);
        document.execCommand('insertHTML', false, htmlContent);
        
        this.handleInput();
    }

    replaceAllContent(newContent) {
        // Convert text to HTML with proper formatting if it's plain text
        const htmlContent = typeof newContent === 'string' && !newContent.includes('<') 
            ? this.convertTextToHTML(newContent) 
            : newContent;
            
        this.setContent(htmlContent);
        eventBus.emit('editor:content-changed', { content: htmlContent });
    }

    appendContent(content) {
        if (!this.editor) return;
        
        // Convert content to HTML if it's plain text
        const htmlContent = typeof content === 'string' && !content.includes('<') 
            ? this.convertTextToHTML(content) 
            : content;
        
        const currentContent = this.getContent();
        const separator = currentContent ? '<br><br>' : '';
        const newContent = currentContent + separator + htmlContent;
        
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
        if (!text) return '';
        
        // First escape HTML entities
        let html = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        
        // Convert basic markdown formatting
        html = html
            // Headers: # ## ### (must be at start of line)
            .replace(/^### (.*$)/gm, '<h3>$1</h3>')
            .replace(/^## (.*$)/gm, '<h2>$1</h2>')
            .replace(/^# (.*$)/gm, '<h1>$1</h1>')
            // Bold: **text** or __text__
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/__(.*?)__/g, '<strong>$1</strong>')
            // Italic: *text* or _text_
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/_(.*?)_/g, '<em>$1</em>')
            // Code inline: `code`
            .replace(/`(.*?)`/g, '<code>$1</code>')
            // Links: [text](url)
            .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
        
        // Process tables first - handle markdown tables
        html = this.processMarkdownTables(html);
        
        // Process lists - handle dash lists (- item)
        html = this.processMarkdownLists(html);
        
        // Convert line breaks - handle multiple consecutive line breaks as paragraph breaks
        const paragraphs = html.split(/\n\s*\n/);
        
        // Process each paragraph
        const processedParagraphs = paragraphs.map(paragraph => {
            // Skip if it's already a list, header, or table
            if (paragraph.includes('<ul>') || paragraph.includes('<h1>') || 
                paragraph.includes('<h2>') || paragraph.includes('<h3>') ||
                paragraph.includes('<table>')) {
                return paragraph;
            }
            
            // Convert single line breaks within paragraphs to <br>
            const lines = paragraph.split('\n').map(line => line.trim()).filter(line => line);
            if (lines.length === 0) return '';
            
            // Join lines with <br> and wrap in <p>
            return '<p>' + lines.join('<br>') + '</p>';
        }).filter(p => p);
        
        return processedParagraphs.join('');
    }

    processMarkdownLists(text) {
        const lines = text.split('\n');
        const result = [];
        let inList = false;
        let lastIndent = -1;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Check if line is a list item (starts with - and space)
            const listMatch = line.match(/^(\s*)-\s+(.+)$/);
            
            if (listMatch) {
                const indentation = listMatch[1].length;
                const content = listMatch[2];
                
                if (!inList) {
                    // Start first list
                    result.push('<ul>');
                    inList = true;
                    lastIndent = indentation;
                } else if (indentation > lastIndent) {
                    // Nested list - add a new ul inside the last li
                    // First, we need to modify the last added li to contain the ul
                    const lastIndex = result.length - 1;
                    if (result[lastIndex].startsWith('<li>') && result[lastIndex].endsWith('</li>')) {
                        const lastContent = result[lastIndex].slice(4, -5); // Remove <li> and </li>
                        result[lastIndex] = `<li>${lastContent}<ul>`;
                    }
                    lastIndent = indentation;
                } else if (indentation < lastIndent) {
                    // Going back to higher level
                    result.push('</ul></li>');
                    lastIndent = indentation;
                }
                
                result.push(`<li>${content}</li>`);
            } else {
                // Not a list item - close any open list
                if (inList) {
                    // Close any nested lists first
                    if (lastIndent > 0) {
                        result.push('</ul></li>');
                    }
                    result.push('</ul>');
                    inList = false;
                    lastIndent = -1;
                }
                result.push(line);
            }
        }
        
        // Close any remaining open list
        if (inList) {
            if (lastIndent > 0) {
                result.push('</ul></li>');
            }
            result.push('</ul>');
        }
        
        return result.join('\n');
    }

    processMarkdownTables(text) {
        const lines = text.split('\n');
        const result = [];
        let inTable = false;
        let tableRows = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // Check if line looks like a table row (contains | and has content)
            const isTableRow = line.includes('|') && line.length > 2 && !line.match(/^\s*\|[\s\-\|]*\|\s*$/);
            const isSeparatorRow = line.match(/^\s*\|[\s\-\|]*\|\s*$/);
            
            if (isTableRow) {
                if (!inTable) {
                    inTable = true;
                    tableRows = [];
                }
                // Parse the row - handle both |col|col| and col|col formats
                let cells;
                if (line.startsWith('|') && line.endsWith('|')) {
                    // Standard format: |col1|col2|
                    cells = line.slice(1, -1).split('|').map(cell => cell.trim());
                } else {
                    // Alternative format: col1|col2
                    cells = line.split('|').map(cell => cell.trim());
                }
                
                // Filter out empty cells
                cells = cells.filter(cell => cell.length > 0);
                
                if (cells.length > 0) {
                    tableRows.push(cells);
                }
            } else if (isSeparatorRow && inTable) {
                // Skip separator rows (|-----|-----|)
                continue;
            } else {
                // Not a table row - if we were in a table, process it
                if (inTable && tableRows.length > 0) {
                    result.push(this.buildHtmlTable(tableRows));
                    inTable = false;
                    tableRows = [];
                }
                if (line.length > 0) {
                    result.push(line);
                }
            }
        }
        
        // Handle table at end of text
        if (inTable && tableRows.length > 0) {
            result.push(this.buildHtmlTable(tableRows));
        }
        
        return result.join('\n');
    }

    buildHtmlTable(rows) {
        if (rows.length === 0) return '';
        
        let html = '<table>';
        
        // First row is header
        if (rows.length > 0) {
            html += '<thead><tr>';
            rows[0].forEach(cell => {
                html += `<th>${cell}</th>`;
            });
            html += '</tr></thead>';
        }
        
        // Remaining rows are body
        if (rows.length > 1) {
            html += '<tbody>';
            for (let i = 1; i < rows.length; i++) {
                html += '<tr>';
                rows[i].forEach(cell => {
                    html += `<td>${cell}</td>`;
                });
                html += '</tr>';
            }
            html += '</tbody>';
        }
        
        html += '</table>';
        return html;
    }
}