const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
require('dotenv').config();

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Your OpenAI API key
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

// Generate meme endpoint
app.post('/api/generate-meme', async (req, res) => {
    try {
        const { stockInput } = req.body;
        
        if (!stockInput) {
            return res.status(400).json({ error: 'Stock input is required' });
        }

        console.log(`Generating meme for: ${stockInput}`);

        // Step 1: Generate meme concept using GPT-4
        const conceptResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-4',
                messages: [{
                    role: 'user',
                    content: `Create a clever trading meme concept for "${stockInput}". Return JSON with: "imagePrompt" (detailed description for image generation), "caption" (witty caption under 100 chars), "description" (why it's funny).`
                }],
                max_tokens: 300,
                temperature: 0.8
            })
        });

        const conceptData = await conceptResponse.json();
        const memeData = JSON.parse(conceptData.choices[0].message.content);

        // Step 2: Generate image with DALL-E 3
        const imageResponse = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'dall-e-3',
                prompt: `Trading meme: ${memeData.imagePrompt}. Clean, professional, cartoon style.`,
                size: '1024x1024'
            })
        });

        const imageData = await imageResponse.json();
        
        res.json({
            success: true,
            meme: {
                imageUrl: imageData.data[0].url,
                caption: memeData.caption,
                description: memeData.description,
                stockInput: stockInput
            }
        });

    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: 'Failed to generate meme' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'Server running!' });
});

app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
});

