# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Scribe is an intelligent writing assistant that integrates AI directly into a three-column interface. It allows users to create and manage documents, write with a rich text editor, and leverage custom AI agents for recurring writing tasks. Built with Node.js backend and modular ES6 frontend, it provides a comprehensive writing environment focused on productivity and AI-powered automation.

## Development Commands

### Start Development Server
```bash
npm run dev
# or
./start-server.sh
```
This kills any existing server process and starts the server at http://localhost:3001

### Start Production Server
```bash
npm start
```

### Stop Server
```bash
npm run stop
```

### Health Check / Basic Test
```bash
npm test
```
This runs a simple curl health check against the running server.

## Architecture

### Backend (Node.js/Express)
- **server.js**: Main Express server with LLM API integration
  - `/api/generate` for single text generation
  - `/api/stream` for streaming text responses
  - Supports both OpenAI and Anthropic providers
  - Health check endpoint at `/api/health`

### Frontend (Three-Column Architecture)

#### Core Modules (`js/core/`)
- **EventBus.js**: Central event system for modular communication
- **DocumentManager.js**: Document management with search, creation, and persistence
- **RichEditor.js**: WYSIWYG editor with formatting toolbar and content operations

#### AI Modules (`js/ai/`)
- **AIService.js**: LLM API integration with provider management
- **AIPanel.js**: Right-column AI assistant with standard actions and custom instructions
- **AgentManager.js**: Custom agent creation, management, and execution system
- **CommandPalette.js**: Command palette for quick AI actions and navigation
- **InlineComment.js**: Inline commenting and AI suggestions within text
- **QuickActions.js**: Fast AI actions on selected text
- **SuggestionBubble.js**: Contextual AI suggestions and tooltips

#### UI Modules (`js/ui/`)
- **KeyboardShortcuts.js**: Global keyboard shortcuts for all operations
- **DiffViewer.js**: Side-by-side diff viewing for AI-generated changes
- **StatusBar.js**: Bottom status bar with document stats and AI status

#### Core Modules (`js/core/`)
- **EventBus.js**: Central event system for modular communication
- **DocumentManager.js**: Document management with search, creation, and persistence
- **RichEditor.js**: WYSIWYG editor with formatting toolbar and content operations
- **Editor.js**: Additional editor functionality and text manipulation

#### File Management (`js/file/`)
- **FileManager.js**: File system operations and document persistence

#### Main Application
- **scribe-app.js**: Main application bootstrapper that coordinates all modules
- **index.html**: Three-column Scribe interface layout
- **styles.css**: Complete Scribe styling with teal accent color and professional design

## Key Features & Keyboard Shortcuts

### Three-Column Layout
- **Left Column**: Document management with search and creation
- **Center Column**: Rich text editor with formatting toolbar
- **Right Column**: AI assistant with custom instructions and agents

### AI-Powered Writing
- **Standard Actions**: Correct, improve, make concise/longer, bullet points, email format, simplify
- **Custom Instructions**: Free-form AI commands for specific text operations
- **Personal Agents**: Create and save custom prompts for recurring writing tasks
- **Preview & Apply**: See AI results before applying to your document

### Document Operations
- **Ctrl+N**: New Scribe document
- **Ctrl+O**: Open document
- **Ctrl+S**: Save current document
- **Escape**: Close all modals and overlays

### AI Operations
- **Ctrl+Space**: AI suggestions at cursor
- **Ctrl+K**: Quick AI actions overlay
- **Ctrl+E**: Custom AI instruction
- **Ctrl+/**: Comment selection with AI

### Editor Operations
- **Ctrl+D**: Select next occurrence
- **Ctrl+Shift+L**: Select all occurrences
- **Ctrl+B**: Bold formatting
- **Ctrl+I**: Italic formatting  
- **Ctrl+U**: Underline formatting

### Rich Editor Features
- Heading levels, lists, and links through toolbar
- Auto-save with real-time word and character counts
- Quick actions overlay with common AI transformations

## AI Integration Design

The AI system is designed around the three-column workflow with multiple interaction modes:

1. **Right-Column Assistant**: All AI interactions happen in the dedicated right panel
2. **Command Palette**: Ctrl+E opens a command palette for custom AI instructions
3. **Quick Actions**: Ctrl+K provides fast access to common transformations (improve, fix grammar, summarize, translate, etc.)
4. **Inline Comments**: Ctrl+/ adds AI-powered comments and suggestions inline
5. **Personal Agents**: User-created prompts for recurring tasks with one-click execution
6. **Suggestion Bubbles**: Contextual AI suggestions and tooltips appear while editing
7. **Diff Viewer**: Side-by-side comparison of original and AI-generated content
8. **Preview Workflow**: AI results appear in a preview panel with multiple application options
9. **Smart Context**: AI automatically considers both document content and selected text

## API Configuration

- API keys stored in localStorage: `openai_api_key`, `anthropic_api_key`
- Access via AI Settings button (⚙️) in top bar
- Default models:
  - OpenAI: gpt-4o-mini (fast), gpt-4o (standard), o1-mini (reasoning)
  - Anthropic: claude-3-5-haiku-20241022 (fast), claude-3-5-sonnet-20241022 (standard/reasoning)

## Event-Driven Architecture

The application uses a central EventBus for modular communication:
- `editor:*` events for editor state changes
- `ai:*` events for AI operations and status
- `file:*` events for file operations
- `ui:*` events for UI interactions

This allows modules to be loosely coupled and easily testable.

## Clean File Structure

```
/
├── index.html          # Three-column Scribe interface
├── server.js           # Express server with LLM APIs
├── styles.css          # Complete Scribe styling
├── start-server.sh     # Development server script
├── package.json        # Dependencies and scripts
├── CLAUDE.md          # This documentation
└── js/                # Modular frontend code
    ├── app.js         # Additional app initialization
    ├── scribe-app.js  # Main application coordinator
    ├── core/          # Core functionality
    │   ├── EventBus.js        # Event system
    │   ├── DocumentManager.js # Document management
    │   ├── RichEditor.js      # WYSIWYG editor
    │   └── Editor.js          # Additional editor features
    ├── ai/            # AI-powered features
    │   ├── AIService.js       # LLM integration
    │   ├── AIPanel.js         # Right-column AI assistant
    │   ├── AgentManager.js    # Custom agent system
    │   ├── CommandPalette.js  # Command palette
    │   ├── InlineComment.js   # Inline AI comments
    │   ├── QuickActions.js    # Quick AI actions
    │   └── SuggestionBubble.js # AI suggestion tooltips
    ├── ui/            # User interface components
    │   ├── KeyboardShortcuts.js # Global shortcuts
    │   ├── DiffViewer.js      # Diff visualization
    │   └── StatusBar.js       # Status bar
    └── file/          # File management
        └── FileManager.js     # File system operations
```

## Development Philosophy

- **Three-Column Design**: Dedicated spaces for documents, writing, and AI assistance
- **Modular Architecture**: Each feature is a separate module with clear responsibilities
- **Agent-Driven**: Users can create custom AI agents for recurring tasks
- **Preview-First**: All AI results are previewed before application
- **Context-Aware**: AI considers both document content and selection
- **French UI**: Interface in French for French-speaking users
- **Professional**: Clean, modern design suitable for business use