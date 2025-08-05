import { eventBus } from './EventBus.js';

export class DocumentManager {
    constructor() {
        this.documents = [];
        this.currentDocument = null;
        this.nextId = 1;
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        // Load documents from localStorage
        const savedDocuments = localStorage.getItem('scribe_documents');
        if (savedDocuments) {
            this.documents = JSON.parse(savedDocuments);
            this.nextId = Math.max(...this.documents.map(doc => doc.id), 0) + 1;
        }

        // Setup DOM elements
        this.newScribeBtn = document.getElementById('new-scribe');
        this.searchInput = document.getElementById('document-search');
        this.documentsList = document.getElementById('documents-list');

        // Bind events
        this.newScribeBtn.addEventListener('click', () => this.createNewDocument());
        this.searchInput.addEventListener('input', (e) => this.filterDocuments(e.target.value));

        // Initial render
        this.renderDocuments();
        
        // Create first document if none exist
        if (this.documents.length === 0) {
            this.createNewDocument();
        } else {
            // Load the most recently modified document
            const lastDoc = this.documents.sort((a, b) => 
                new Date(b.lastModified) - new Date(a.lastModified))[0];
            this.selectDocument(lastDoc.id);
        }
    }

    setupEventListeners() {
        eventBus.on('editor:content-changed', ({ content }) => {
            if (this.currentDocument) {
                this.updateCurrentDocument(content);
            }
        });

        eventBus.on('document:save', () => {
            this.saveToStorage();
        });
    }

    createNewDocument() {
        const document = {
            id: this.nextId++,
            title: `Scribe ${this.documents.length + 1}`,
            content: '',
            createdAt: new Date().toISOString(),
            lastModified: new Date().toISOString()
        };

        this.documents.unshift(document);
        this.selectDocument(document.id);
        this.renderDocuments();
        this.saveToStorage();

        eventBus.emit('document:created', { document });
    }

    selectDocument(documentId) {
        const document = this.documents.find(doc => doc.id === documentId);
        if (!document) return;

        // Save current document before switching
        if (this.currentDocument) {
            this.saveToStorage();
        }

        this.currentDocument = document;
        
        // Update UI
        this.renderDocuments();
        
        // Notify editor to load content
        eventBus.emit('document:selected', { 
            document: { ...document } 
        });
    }

    updateCurrentDocument(content) {
        if (!this.currentDocument) return;

        this.currentDocument.content = content;
        this.currentDocument.lastModified = new Date().toISOString();
        
        // Update title based on content (first line or first few words)
        const firstLine = content.split('\n')[0].trim();
        if (firstLine && firstLine !== this.currentDocument.title) {
            this.currentDocument.title = firstLine.slice(0, 50) + (firstLine.length > 50 ? '...' : '');
            this.renderDocuments();
        }

        // Auto-save with debouncing
        this.debounceAutoSave();
    }

    debounceAutoSave() {
        clearTimeout(this.autoSaveTimeout);
        this.autoSaveTimeout = setTimeout(() => {
            this.saveToStorage();
        }, 1000);
    }

    deleteDocument(documentId) {
        if (this.documents.length <= 1) {
            // Don't allow deleting the last document
            return;
        }

        const index = this.documents.findIndex(doc => doc.id === documentId);
        if (index === -1) return;

        this.documents.splice(index, 1);

        // If we deleted the current document, select another one
        if (this.currentDocument && this.currentDocument.id === documentId) {
            const newCurrentDoc = this.documents[0] || null;
            if (newCurrentDoc) {
                this.selectDocument(newCurrentDoc.id);
            }
        }

        this.renderDocuments();
        this.saveToStorage();

        eventBus.emit('document:deleted', { documentId });
    }

    filterDocuments(searchTerm) {
        const filtered = this.documents.filter(doc => 
            doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc.content.toLowerCase().includes(searchTerm.toLowerCase())
        );
        this.renderDocuments(filtered);
    }

    renderDocuments(documentsToRender = this.documents) {
        if (!this.documentsList) return;

        this.documentsList.innerHTML = '';

        if (documentsToRender.length === 0) {
            this.documentsList.innerHTML = '<div class="no-documents">Aucun document trouvé</div>';
            return;
        }

        documentsToRender.forEach(doc => {
            const docElement = document.createElement('div');
            docElement.className = `document-item ${this.currentDocument && this.currentDocument.id === doc.id ? 'active' : ''}`;
            
            const lastModified = new Date(doc.lastModified);
            const timeAgo = this.formatTimeAgo(lastModified);
            
            docElement.innerHTML = `
                <div class="document-title">${this.escapeHtml(doc.title)}</div>
                <div class="document-meta">${timeAgo}</div>
                <button class="document-delete" data-id="${doc.id}" title="Supprimer">×</button>
            `;

            // Select document on click
            docElement.addEventListener('click', (e) => {
                if (e.target.classList.contains('document-delete')) return;
                this.selectDocument(doc.id);
            });

            // Delete document
            const deleteBtn = docElement.querySelector('.document-delete');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
                    this.deleteDocument(doc.id);
                }
            });

            this.documentsList.appendChild(docElement);
        });
    }

    formatTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / (1000 * 60));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffMins < 1) return 'À l\'instant';
        if (diffMins < 60) return `Il y a ${diffMins} min`;
        if (diffHours < 24) return `Il y a ${diffHours}h`;
        if (diffDays < 7) return `Il y a ${diffDays}j`;
        
        return date.toLocaleDateString('fr-FR', { 
            day: 'numeric', 
            month: 'short' 
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveToStorage() {
        localStorage.setItem('scribe_documents', JSON.stringify(this.documents));
    }

    getCurrentDocument() {
        return this.currentDocument;
    }

    getAllDocuments() {
        return [...this.documents];
    }
}