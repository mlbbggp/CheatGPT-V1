const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8787;

const UPSTREAM_URL = process.env.UPSTREAM_URL || 'https://openrouter.ai/api/v1';
const API_KEY = process.env.LLM_API_KEY;

app.use(cors());
app.use(express.json());

// --- NEW: Root Route for Browser Check ---
app.get('/', (req, res) => {
    res.json({
        status: "ONLINE",
        service: "DARKGPT Gateway",
        endpoints: ["/health", "/v1/models", "/v1/chat/completions"]
    });
});

// 1. Health Check Endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'online', 
        timestamp: new Date().toISOString(),
        upstream: UPSTREAM_URL
    });
});

// 2. Models Endpoint
app.get('/v1/models', async (req, res) => {
    try {
        if (!API_KEY) {
            console.warn('LLM_API_KEY missing. Returning fallback model list.');
            return res.json({ data: [{ id: 'default-model' }] });
        }

        const response = await fetch(`${UPSTREAM_URL}/models`, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'HTTP-Referer': 'https://darkgpt.app',
                'X-Title': 'DARKGPT'
            }
        });
        
        if (!response.ok) {
            throw new Error(`Upstream returned ${response.status}`);
        }

        const data = await response.json();
        res.json(data);
    } catch (error) {
        console.error('Models Error:', error.message);
        res.json({ data: [{ id: 'default-model' }] });
    }
});

// 3. Chat Completions Endpoint
app.post('/v1/chat/completions', async (req, res) => {
    try {
        if (!API_KEY) {
            return res.status(500).json({ 
                error: { message: 'Server missing LLM_API_KEY environment variable' } 
            });
        }

        const body = req.body;
        
        const response = await fetch(`${UPSTREAM_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://darkgpt.app',
                'X-Title': 'DARKGPT'
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json(data);
        }

        res.json(data);
    } catch (error) {
        console.error('Chat Error:', error.message);
        res.status(500).json({ 
            error: { message: `Proxy Error: ${error.message}` } 
        });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`[DARKGPT GATEWAY] Listening on port ${PORT}`);
    console.log(`[UPSTREAM] ${UPSTREAM_URL}`);
});
