import express from 'express';
import cors from 'cors';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { runAgent, agentEvents } from './agent.js';
import { getCustomers, initializeCRM } from './crm.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// API: Get all customers in CRM
app.get('/api/customers', (req, res) => {
  res.json(getCustomers());
});

// API: Get backend configuration status
app.get('/api/config', (req, res) => {
  res.json({
    hasOpenaiEnv: !!process.env.OPENAI_API_KEY
  });
});



// API: Reset CRM database
app.post('/api/reset', (req, res) => {
  initializeCRM();
  res.json({ status: 'SUCCESS', message: 'CRM Database has been reset to default profiles.' });
});



// API: Send Chat Message
app.post('/api/chat', async (req, res) => {
  const { customerId, messages, apiKeys } = req.body;

  if (!customerId) {
    return res.status(400).json({ error: 'customerId is required' });
  }
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Run the agent loop. The agent loop emits fine-grained logs as it runs.
  const responseText = await runAgent(customerId, messages, apiKeys || {});
  
  res.json({ response: responseText });
});

// API: Server-Sent Events (SSE) endpoint to stream real-time agent logs
app.get('/api/logs', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send a connection established heartbeat
  res.write(`data: ${JSON.stringify({ type: 'thought', message: 'Admin Log Pipeline Connected.', timestamp: new Date().toISOString() })}\n\n`);

  const onLog = (log) => {
    res.write(`data: ${JSON.stringify(log)}\n\n`);
  };

  // Register listener
  agentEvents.on('log', onLog);

  // Clean up on disconnect
  req.on('close', () => {
    agentEvents.off('log', onLog);
    res.end();
  });
});

// Serve frontend assets in production mode
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// Fallback to index.html in production (Single Page App routing)
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[Server] E-Commerce Refund Agent Backend running on port ${PORT}`);
});
