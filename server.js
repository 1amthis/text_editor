import express from 'express';
import { generateText, streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// CORS for development
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
    } else {
        next();
    }
});

// Helper function to get the right model based on provider
function getModel(provider, modelName, apiKey) {
    if (!apiKey) {
        throw new Error(`API key is required for ${provider}`);
    }
    
    switch (provider) {
        case 'openai':
            const openaiClient = createOpenAI({
                apiKey: apiKey
            });
            return openaiClient(modelName);
        case 'anthropic':
            const anthropicClient = createAnthropic({
                apiKey: apiKey
            });
            return anthropicClient(modelName);
        default:
            throw new Error(`Unsupported provider: ${provider}`);
    }
}

// Generate text endpoint
app.post('/api/generate', async (req, res) => {
    try {
        const {
            provider,
            model: modelName,
            apiKey,
            messages,
            maxTokens = 1000,
            temperature = 0.7
        } = req.body;

        console.log('API Request:', { provider, modelName, hasApiKey: !!apiKey, messagesLength: messages?.length });
        
        if (!provider || !modelName || !apiKey || !messages) {
            return res.status(400).json({
                error: 'Missing required parameters: provider, model, apiKey, messages',
                received: { provider, modelName, hasApiKey: !!apiKey, hasMessages: !!messages }
            });
        }

        const model = getModel(provider, modelName, apiKey);

        const { text } = await generateText({
            model,
            messages,
            maxTokens,
            temperature,
        });

        res.json({ text });
    } catch (error) {
        console.error('Generate API Error:', error);
        res.status(500).json({
            error: error.message || 'Internal server error',
            details: error.code || 'unknown'
        });
    }
});

// Stream text endpoint
app.post('/api/stream', async (req, res) => {
    try {
        const {
            provider,
            model: modelName,
            apiKey,
            messages,
            maxTokens = 1000,
            temperature = 0.7
        } = req.body;

        if (!provider || !modelName || !apiKey || !messages) {
            return res.status(400).json({
                error: 'Missing required parameters: provider, model, apiKey, messages'
            });
        }

        const model = getModel(provider, modelName, apiKey);

        // Set up Server-Sent Events
        res.writeHead(200, {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        });

        const { textStream } = await streamText({
            model,
            messages,
            maxTokens,
            temperature,
        });

        for await (const textPart of textStream) {
            res.write(`data: ${JSON.stringify({ text: textPart })}\n\n`);
        }

        res.write('data: [DONE]\n\n');
        res.end();
    } catch (error) {
        console.error('Stream API Error:', error);
        res.write(`data: ${JSON.stringify({ 
            error: error.message || 'Internal server error',
            details: error.code || 'unknown'
        })}\n\n`);
        res.end();
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Serve the main application
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: error.message
    });
});

// Start server
app.listen(port, () => {
    console.log(`🚀 Scribe - Assistant d'Écriture IA running at http://localhost:${port}`);
    console.log(`📝 Open your browser to start writing with AI assistance`);
    console.log(`🔧 API endpoints available at /api/generate and /api/stream`);
});

export default app;