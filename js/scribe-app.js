import { eventBus } from './core/EventBus.js';
import { DocumentManager } from './core/DocumentManager.js';
import { RichEditor } from './core/RichEditor.js';
import { AIService } from './ai/AIService.js';
import { AIPanel } from './ai/AIPanel.js';
import { AgentManager } from './ai/AgentManager.js';
import { KeyboardShortcuts } from './ui/KeyboardShortcuts.js';
import { DiffViewer } from './ui/DiffViewer.js';
import { InlineSuggestions } from './ui/InlineSuggestions.js';

class ScribeApp {
    constructor() {
        this.documentManager = null;
        this.richEditor = null;
        this.aiService = null;
        this.aiPanel = null;
        this.agentManager = null;
        this.keyboardShortcuts = null;
        this.diffViewer = null;
        this.inlineSuggestions = null;
        
        this.initialize();
    }

    async initialize() {
        try {
            console.log('🚀 Initializing Scribe...');
            
            // Initialize core services
            this.aiService = new AIService();
            await this.aiService.initialize();
            
            // Initialize managers
            this.documentManager = new DocumentManager();
            this.richEditor = new RichEditor();
            this.agentManager = new AgentManager(this.aiService);
            this.aiPanel = new AIPanel(this.aiService);
            
            // Initialize UI
            this.keyboardShortcuts = new KeyboardShortcuts();
            this.diffViewer = new DiffViewer();
            this.inlineSuggestions = new InlineSuggestions();
            
            // Setup cross-component communication
            this.setupEventBridge();
            
            console.log('✅ Scribe initialized successfully');
            
        } catch (error) {
            console.error('❌ Failed to initialize Scribe:', error);
            this.showError('Échec de l\'initialisation de l\'application');
        }
    }

    setupEventBridge() {
        // Bridge editor events for AI panel
        eventBus.on('editor:get-selection', ({ callback }) => {
            const selectedText = this.richEditor.getSelectedText();
            callback(selectedText);
        });

        eventBus.on('editor:get-content', ({ callback }) => {
            const content = this.richEditor.getPlainText();
            callback(content);
        });

        // Bridge AI result actions to editor
        eventBus.on('editor:replace-selection', ({ text }) => {
            this.richEditor.replaceSelection(text);
        });

        eventBus.on('editor:replace-all', ({ text }) => {
            this.richEditor.replaceAllContent(text);
        });

        // Handle UI control events
        eventBus.on('ui:toggle-focus-mode', () => {
            this.aiPanel.toggleFocusMode();
        });

        eventBus.on('ui:toggle-docs-panel', () => {
            this.aiPanel.togglePanel('documents');
        });

        eventBus.on('ui:toggle-ai-panel', () => {
            this.aiPanel.togglePanel('ai');
        });

        eventBus.on('editor:insert-below', ({ text }) => {
            this.richEditor.appendContent(text);
        });

        // AI loading states
        eventBus.on('ai:loading-start', () => {
            this.setAILoadingState(true);
        });

        eventBus.on('ai:loading-end', () => {
            this.setAILoadingState(false);
        });

        // Document events
        eventBus.on('document:selected', ({ document }) => {
            console.log(`📄 Document selected: ${document.title}`);
        });

        eventBus.on('document:created', ({ document }) => {
            console.log(`📄 Document created: ${document.title}`);
            this.richEditor.focus();
        });

        // Agent events
        eventBus.on('agent:created', ({ agent }) => {
            console.log(`🤖 Agent created: ${agent.name}`);
        });

        eventBus.on('agent:executed', ({ agent, result }) => {
            console.log(`🤖 Agent executed: ${agent.name}`);
        });

        // Error handling
        eventBus.on('ai:error', ({ error }) => {
            this.showError(`Erreur IA: ${error}`);
        });

        // Keyboard shortcuts
        this.setupKeyboardShortcuts();
    }

    setupKeyboardShortcuts() {
        // Ctrl+N - New document
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.documentManager.createNewDocument();
            }
        });

        // Ctrl+S - Save document
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                eventBus.emit('document:save');
                this.showNotification('Document sauvegardé', 'success');
            }
        });

        // Ctrl+/ - Quick AI action on selection
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.executeQuickAIAction();
            }
        });

        // Escape - Close all modals/overlays
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllOverlays();
            }
        });
    }

    async executeQuickAIAction() {
        const selectedText = this.richEditor.getSelectedText();
        if (!selectedText) {
            this.showNotification('Sélectionnez du texte pour utiliser cette fonction', 'warning');
            return;
        }

        // Default quick action: improve text
        try {
            this.setAILoadingState(true);
            const result = await this.aiService.improveText(selectedText);
            this.aiPanel.showResult(result);
        } catch (error) {
            this.showError(`Erreur lors de l'amélioration: ${error.message}`);
        } finally {
            this.setAILoadingState(false);
        }
    }

    setAILoadingState(isLoading) {
        const aiPanel = document.querySelector('.ai-panel');
        if (aiPanel) {
            aiPanel.classList.toggle('loading', isLoading);
        }

        // Disable AI buttons during loading
        const aiButtons = document.querySelectorAll('.ai-action-btn, .agent-btn');
        aiButtons.forEach(btn => {
            btn.disabled = isLoading;
        });
    }

    closeAllOverlays() {
        // Close modals
        const modals = document.querySelectorAll('.modal:not(.hidden)');
        modals.forEach(modal => {
            modal.classList.add('hidden');
        });

        // Hide AI results
        if (this.aiPanel) {
            this.aiPanel.hideResult();
        }
    }

    showError(message) {
        console.error(message);
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `scribe-notification notification-${type}`;
        notification.textContent = message;
        
        // Styling
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-size: 14px;
            font-weight: 500;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            transform: translateX(400px);
            transition: transform 0.3s ease;
        `;

        // Colors based on type
        const colors = {
            success: '#10B981',
            error: '#EF4444',
            warning: '#F59E0B',
            info: '#3B82F6'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);

        // Slide in animation
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Auto remove
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, 3000);
    }

    // Public API for accessing components
    getDocumentManager() {
        return this.documentManager;
    }

    getRichEditor() {
        return this.richEditor;
    }

    getAIService() {
        return this.aiService;
    }

    getAgentManager() {
        return this.agentManager;
    }

    getAIPanel() {
        return this.aiPanel;
    }

    // Statistics and debugging
    getStats() {
        return {
            documents: this.documentManager?.documents?.length || 0,
            agents: this.agentManager?.agents?.length || 0,
            currentProvider: this.aiService?.currentProvider || 'none',
            hasValidApiKey: this.aiService?.hasValidApiKey() || false
        };
    }

    // Development helpers
    debugInfo() {
        console.log('🔍 Scribe Debug Info:', {
            stats: this.getStats(),
            currentDocument: this.documentManager?.getCurrentDocument()?.title || 'none',
            editorContent: this.richEditor?.getPlainText()?.slice(0, 100) + '...' || 'empty',
            selectedText: this.richEditor?.getSelectedText() || 'none'
        });
    }
}

// Initialize the app
const scribeApp = new ScribeApp();

// Make it globally available for debugging
window.scribe = scribeApp;

// Add some global keyboard shortcuts for debugging
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        scribeApp.debugInfo();
    }
});

export default scribeApp;