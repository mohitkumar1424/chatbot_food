import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';

const app = express();
const upload = multer({ dest: 'uploads/' });

// Detect provider and API key
const { OPENAI_API_KEY, DEEPSEEK_API_KEY, PROVIDER } = process.env;

function detectProvider() {
    if (PROVIDER) return PROVIDER; // optional override: 'openai' | 'deepseek'
    if (DEEPSEEK_API_KEY) return 'deepseek';
    if (OPENAI_API_KEY) return 'openai';
    return null;
}

const provider = detectProvider();
if (!provider) {
    console.error("❌ ERROR: Missing API key. Set DEEPSEEK_API_KEY or OPENAI_API_KEY in .env");
    process.exit(1);
}

// Serve frontend files
app.use(express.static(path.resolve('./')));

// Chat endpoint
app.post('/chat', upload.single('image'), async (req, res) => {
    try {
        const userMessage = req.body.message || '';
        const imagePath = req.file?.path;

        // Build OpenAI-compatible message format
        const content = [{ type: "text", text: userMessage }];
        if (imagePath) {
            const base64Image = fs.readFileSync(imagePath).toString("base64");
            content.push({
                type: "image_url",
                image_url: `data:image/jpeg;base64,${base64Image}`
            });
        }

        // Provider selection
        const hasImage = Boolean(imagePath);
        let endpoint = '';
        let headers = { "Content-Type": "application/json" };
        let model = '';

        if (provider === 'deepseek') {
            endpoint = 'https://api.deepseek.com/chat/completions';
            headers = { ...headers, Authorization: `Bearer ${DEEPSEEK_API_KEY}` };
            // DeepSeek chat model (text). If image present, append a note since vision may not be supported.
            model = 'deepseek-chat';
            if (hasImage) {
                content.push({ type: 'text', text: "\n[Note] An image was attached, but the selected provider/model is handling text only." });
            }
        } else if (provider === 'openrouter') {
            endpoint = 'https://openrouter.ai/api/v1/chat/completions';
            headers = { 
                ...headers, 
                Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                'HTTP-Referer': 'http://localhost:3000',
                'X-Title': 'Foodhack Chatbot'
            };
            // Use DeepSeek model on OpenRouter, or GPT-4o if image present
            model = hasImage ? 'openai/gpt-4o' : 'deepseek/deepseek-chat';
        } else {
            // OpenAI
            endpoint = 'https://api.openai.com/v1/chat/completions';
            headers = { ...headers, Authorization: `Bearer ${OPENAI_API_KEY}` };
            model = 'gpt-4o';
        }

        // Simple response approach for now
        const payload = { 
            model, 
            messages: [{ role: 'user', content }]
        };
        console.log(`📤 Sending to ${provider.toUpperCase()} (${endpoint})`, JSON.stringify(payload, null, 2));

        const apiRes = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload)
        });

        const botData = await apiRes.json();
        console.log("📥 Provider Response:", JSON.stringify(botData, null, 2));

        if (!botData.choices || !botData.choices[0]?.message?.content) {
            const code = botData.error?.code || botData.error?.type;
            if (code === 'insufficient_quota') {
                throw new Error("API quota exceeded. Please check your billing or use a different API key.");
            }
            if (code === 'invalid_api_key') {
                throw new Error("Invalid API key. Please check your .env file.");
            }
            throw new Error(botData.error?.message || "No valid response from provider");
        }

        res.json({ reply: botData.choices[0].message.content });

        // Cleanup uploaded file
        if (imagePath) fs.unlinkSync(imagePath);

    } catch (err) {
        console.error("❌ Server Error:", err);
        res.status(500).json({ reply: `Error: ${err.message}` });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
