import { eventBus } from '../core/EventBus.js';

export class DiffViewer {
    constructor() {
        this.isActive = false;
        this.originalText = '';
        this.newText = '';
        this.diffContainer = null;
        this.editorContainer = null;
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        this.editorContainer = document.querySelector('.editor-content');
        this.createDiffContainer();
    }

    createDiffContainer() {
        this.diffContainer = document.createElement('div');
        this.diffContainer.className = 'diff-container hidden';
        this.diffContainer.innerHTML = `
            <div class="diff-header">
                <h4>Proposition d'amélioration</h4>
                <div class="diff-actions">
                    <button id="accept-diff" class="diff-btn accept-btn">✓ Accepter</button>
                    <button id="reject-diff" class="diff-btn reject-btn">✗ Rejeter</button>
                    <button id="edit-diff" class="diff-btn edit-btn">✎ Modifier</button>
                </div>
            </div>
            <div class="diff-content">
                <div class="diff-side original">
                    <div class="diff-label">Original</div>
                    <div class="diff-text" id="original-text"></div>
                </div>
                <div class="diff-side modified">
                    <div class="diff-label">Proposé</div>
                    <div class="diff-text" id="modified-text" contenteditable="true"></div>
                </div>
            </div>
        `;
        
        this.editorContainer.appendChild(this.diffContainer);
        this.setupDiffActions();
    }

    setupDiffActions() {
        const acceptBtn = document.getElementById('accept-diff');
        const rejectBtn = document.getElementById('reject-diff');
        const editBtn = document.getElementById('edit-diff');
        const modifiedText = document.getElementById('modified-text');

        acceptBtn.addEventListener('click', () => this.acceptDiff());
        rejectBtn.addEventListener('click', () => this.rejectDiff());
        editBtn.addEventListener('click', () => this.enableEdit());

        // Auto-save modifications
        modifiedText.addEventListener('input', () => {
            this.newText = modifiedText.innerHTML;
        });

        // Close on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isActive) {
                this.rejectDiff();
            }
        });
    }

    setupEventListeners() {
        eventBus.on('ai:show-diff', ({ originalText, newText, action }) => {
            this.showDiff(originalText, newText, action);
        });

        eventBus.on('ai:hide-diff', () => {
            this.hideDiff();
        });
    }

    showDiff(originalText, newText, action = 'Amélioration') {
        this.originalText = originalText;
        this.newText = newText;
        this.isActive = true;

        // Update header
        const header = this.diffContainer.querySelector('.diff-header h4');
        header.textContent = `Proposition : ${action}`;

        // Show original and modified text
        const originalEl = document.getElementById('original-text');
        const modifiedEl = document.getElementById('modified-text');

        originalEl.innerHTML = this.formatTextForDiff(originalText);
        modifiedEl.innerHTML = this.formatTextForDiff(newText);

        // Show diff container and hide regular editor
        this.diffContainer.classList.remove('hidden');
        document.getElementById('rich-editor').style.display = 'none';

        // Focus on modified text for potential editing
        modifiedEl.focus();

        eventBus.emit('editor:diff-mode-active', { active: true });
    }

    hideDiff() {
        this.diffContainer.classList.add('hidden');
        document.getElementById('rich-editor').style.display = 'block';
        this.isActive = false;

        eventBus.emit('editor:diff-mode-active', { active: false });
    }

    acceptDiff() {
        // Get the potentially edited content
        const modifiedText = document.getElementById('modified-text');
        const finalText = this.extractTextFromDiff(modifiedText.innerHTML);

        eventBus.emit('editor:apply-diff', { 
            originalText: this.originalText,
            newText: finalText 
        });

        this.hideDiff();
        this.showNotification('Modifications appliquées', 'success');
    }

    rejectDiff() {
        this.hideDiff();
        this.showNotification('Modifications ignorées', 'info');
    }

    enableEdit() {
        const modifiedText = document.getElementById('modified-text');
        modifiedText.focus();
        
        // Select all text for easy editing
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(modifiedText);
        selection.removeAllRanges();
        selection.addRange(range);

        this.showNotification('Vous pouvez maintenant modifier le texte proposé', 'info');
    }

    formatTextForDiff(text) {
        // Convert plain text to HTML with basic formatting
        // This could be enhanced with actual diff highlighting
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>')
            .replace(/^/, '<p>')
            .replace(/$/, '</p>');
    }

    extractTextFromDiff(html) {
        // Convert HTML back to plain text for application
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    // Enhanced diff with word-level comparison
    createWordDiff(originalText, newText) {
        const originalWords = originalText.split(/(\s+)/);
        const newWords = newText.split(/(\s+)/);
        
        // Simple diff algorithm - could be enhanced with proper diff library
        const diff = this.computeWordDiff(originalWords, newWords);
        
        return {
            original: this.renderDiffWords(diff.original),
            modified: this.renderDiffWords(diff.modified)
        };
    }

    computeWordDiff(original, modified) {
        // Simplified diff - in a real implementation, you'd use a proper diff algorithm
        const result = {
            original: original.map(word => ({ word, type: 'unchanged' })),
            modified: modified.map(word => ({ word, type: 'unchanged' }))
        };

        // Mark differences (simplified)
        for (let i = 0; i < Math.max(original.length, modified.length); i++) {
            if (original[i] !== modified[i]) {
                if (result.original[i]) result.original[i].type = 'removed';
                if (result.modified[i]) result.modified[i].type = 'added';
            }
        }

        return result;
    }

    renderDiffWords(diffWords) {
        return diffWords.map(({ word, type }) => {
            const className = type === 'removed' ? 'removed' : 
                            type === 'added' ? 'added' : '';
            return className ? `<span class="${className}">${word}</span>` : word;
        }).join('');
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `diff-notification notification-${type}`;
        notification.textContent = message;
        
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-size: 14px;
            font-weight: 500;
            z-index: 10001;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            transform: translateX(400px);
            transition: transform 0.3s ease;
        `;

        const colors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 3000);
    }

    isInDiffMode() {
        return this.isActive;
    }

    getCurrentDiff() {
        if (!this.isActive) return null;
        
        return {
            original: this.originalText,
            modified: this.newText
        };
    }
}