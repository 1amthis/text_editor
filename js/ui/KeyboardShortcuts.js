import { eventBus } from '../core/EventBus.js';

export class KeyboardShortcuts {
    constructor() {
        this.shortcuts = new Map();
        this.setupDefaultShortcuts();
        this.initializeEventListeners();
    }

    setupDefaultShortcuts() {
        // File operations
        this.register('ctrl+n', () => eventBus.emit('file:new'));
        this.register('ctrl+o', () => eventBus.emit('file:open'));
        this.register('ctrl+s', () => eventBus.emit('file:save'));
        
        // AI operations
        this.register('ctrl+space', () => eventBus.emit('ai:suggest-at-cursor'));
        this.register('ctrl+k', () => eventBus.emit('ai:quick-actions'));
        this.register('ctrl+e', () => eventBus.emit('ai:custom-instruction'));
        this.register('ctrl+/', () => eventBus.emit('ai:comment-selection'));
        
        // UI operations
        this.register('ctrl+\\', () => eventBus.emit('ui:toggle-focus-mode'));
        this.register('ctrl+shift+d', () => eventBus.emit('ui:toggle-docs-panel'));
        this.register('ctrl+shift+a', () => eventBus.emit('ui:toggle-ai-panel'));
        
        // Editor operations
        this.register('ctrl+d', () => eventBus.emit('editor:select-next-occurrence'));
        this.register('escape', () => eventBus.emit('ui:close-all-overlays'));
        this.register('ctrl+shift+l', () => eventBus.emit('editor:select-all-occurrences'));
        
        // Suggestion shortcuts
        this.register('ctrl+enter', () => eventBus.emit('suggestion:accept'));
        this.register('ctrl+shift+enter', () => eventBus.emit('suggestion:reject'));
    }

    initializeEventListeners() {
        eventBus.on('editor:keydown', ({ event }) => {
            this.handleKeyDown(event);
        });

        document.addEventListener('keydown', (e) => {
            this.handleKeyDown(e);
        });
    }

    handleKeyDown(event) {
        const shortcut = this.getShortcutString(event);
        
        if (this.shortcuts.has(shortcut)) {
            event.preventDefault();
            event.stopPropagation();
            
            const handler = this.shortcuts.get(shortcut);
            try {
                handler(event);
            } catch (error) {
                console.error(`Error executing shortcut ${shortcut}:`, error);
            }
        }
    }

    getShortcutString(event) {
        const parts = [];
        
        if (event.ctrlKey || event.metaKey) parts.push('ctrl');
        if (event.shiftKey) parts.push('shift');
        if (event.altKey) parts.push('alt');
        
        let key = event.key.toLowerCase();
        
        // Normalize special keys
        if (key === ' ') key = 'space';
        if (key === 'escape') key = 'escape';
        
        parts.push(key);
        
        return parts.join('+');
    }

    register(shortcut, handler) {
        this.shortcuts.set(shortcut.toLowerCase(), handler);
    }

    unregister(shortcut) {
        this.shortcuts.delete(shortcut.toLowerCase());
    }

    getRegisteredShortcuts() {
        return Array.from(this.shortcuts.keys());
    }
}