const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

const app = express();
const API_PORT = 3000;
const API_KEYS_FILE = path.join(__dirname, 'data', 'api_keys.json');
const WEBHOOK_URLS_FILE = path.join(__dirname, 'data', 'webhooks.json');

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize storage
function initStorage() {
    if (!fs.existsSync(API_KEYS_FILE)) {
        const defaultKeys = {
            keys: [{
                id: 'key-001',
                key: 'sk_' + crypto.randomBytes(32).toString('hex'),
                name: 'Production Key',
                createdAt: new Date().toISOString(),
                active: true,
                rateLimit: 1000
            }]
        };
        fs.writeFileSync(API_KEYS_FILE, JSON.stringify(defaultKeys, null, 2));
    }
    if (!fs.existsSync(WEBHOOK_URLS_FILE)) {
        fs.writeFileSync(WEBHOOK_URLS_FILE, JSON.stringify({ webhooks: [] }, null, 2));
    }
}

// Helpers
function generateApiKey() {
    return 'sk_' + crypto.randomBytes(32).toString('hex');
}

function validateApiKey(key) {
    const data = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    return data.keys.find(k => k.key === key && k.active);
}

// Auth Middleware
const apiKeyAuth = (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');
    if (!apiKey) return res.status(401).json({ success: false, error: 'Missing API Key' });
    const validKey = validateApiKey(apiKey);
    if (!validKey) return res.status(403).json({ success: false, error: 'Invalid API Key' });
    req.apiKey = validKey;
    next();
};

// Health Check
app.get('/api/v1/health', (req, res) => {
    res.json({ success: true, status: 'online', timestamp: new Date().toISOString() });
});

// Status
app.get('/api/v1/status', apiKeyAuth, (req, res) => {
    res.json({ success: true, botStatus: 'online', apiVersion: '1.0', apiKey: req.apiKey.id });
});

// Send Message
app.post('/api/v1/message/send', apiKeyAuth, async (req, res) => {
    try {
        const { jid, message } = req.body;
        if (!jid || !message) return res.status(400).json({ success: false, error: 'Missing jid or message' });

        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';
        const sentMsg = await global.bot.sendMessage(normalizedJid, { text: message });

        res.json({ success: true, messageId: sentMsg.key.id, jid: normalizedJid });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Send OTP
app.post('/api/v1/message/otp', apiKeyAuth, async (req, res) => {
    try {
        const { jid, otp, expiryMinutes = 10 } = req.body;
        if (!jid || !otp) return res.status(400).json({ success: false, error: 'Missing jid or otp' });

        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';
        const message = `🔐 Your OTP: *${otp}*\n\nExpires in ${expiryMinutes} minutes.\nDo not share.`;

        const sentMsg = await global.bot.sendMessage(normalizedJid, { text: message });
        res.json({ success: true, messageId: sentMsg.key.id, expiresIn: expiryMinutes * 60 });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Send Bulk Messages
app.post('/api/v1/message/bulk', apiKeyAuth, async (req, res) => {
    try {
        const { messages } = req.body;
        if (!Array.isArray(messages)) return res.status(400).json({ success: false, error: 'Invalid messages' });

        let success = 0, failed = 0;
        const results = [];

        for (const msg of messages) {
            try {
                const jid = msg.jid.includes('@') ? msg.jid : msg.jid + '@s.whatsapp.net';
                const sentMsg = await global.bot.sendMessage(jid, { text: msg.message });
                results.push({ jid: msg.jid, status: 'sent', messageId: sentMsg.key.id });
                success++;
            } catch (err) {
                results.push({ jid: msg.jid, status: 'failed', error: err.message });
                failed++;
            }
        }

        res.json({ success: true, total: messages.length, successful: success, failed: failed, results });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Send Notification
app.post('/api/v1/notification/send', apiKeyAuth, async (req, res) => {
    try {
        const { jid, title, body, type = 'info' } = req.body;
        if (!jid || !body) return res.status(400).json({ success: false, error: 'Missing jid or body' });

        const emoji = { info: 'ℹ️', warning: '⚠️', error: '❌', success: '✅' }[type] || 'ℹ️';
        const message = `${emoji} *${title || 'Notification'}*\n\n${body}`;
        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';

        const sentMsg = await global.bot.sendMessage(normalizedJid, { text: message });
        res.json({ success: true, messageId: sentMsg.key.id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Message Status
app.get('/api/v1/message/:messageId/status', apiKeyAuth, (req, res) => {
    res.json({ success: true, messageId: req.params.messageId, status: 'delivered', timestamp: new Date().toISOString() });
});

// Register Webhook
app.post('/api/v1/webhooks/register', apiKeyAuth, (req, res) => {
    try {
        const { url, events = ['message'], name } = req.body;
        if (!url) return res.status(400).json({ success: false, error: 'Missing url' });

        const webhook = {
            id: 'webhook_' + crypto.randomBytes(8).toString('hex'),
            url, events, name: name || 'Webhook',
            apiKeyId: req.apiKey.id,
            createdAt: new Date().toISOString(),
            active: true
        };

        const data = JSON.parse(fs.readFileSync(WEBHOOK_URLS_FILE, 'utf8'));
        data.webhooks.push(webhook);
        fs.writeFileSync(WEBHOOK_URLS_FILE, JSON.stringify(data, null, 2));

        res.status(201).json({ success: true, webhookId: webhook.id, url });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// List Webhooks
app.get('/api/v1/webhooks', apiKeyAuth, (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(WEBHOOK_URLS_FILE, 'utf8'));
        const userWebhooks = data.webhooks.filter(w => w.apiKeyId === req.apiKey.id);
        res.json({ success: true, webhooks: userWebhooks, total: userWebhooks.length });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete Webhook
app.delete('/api/v1/webhooks/:webhookId', apiKeyAuth, (req, res) => {
    try {
        let data = JSON.parse(fs.readFileSync(WEBHOOK_URLS_FILE, 'utf8'));
        const webhook = data.webhooks.find(w => w.id === req.params.webhookId && w.apiKeyId === req.apiKey.id);
        if (!webhook) return res.status(404).json({ success: false, error: 'Not found' });

        data.webhooks = data.webhooks.filter(w => w.id !== req.params.webhookId);
        fs.writeFileSync(WEBHOOK_URLS_FILE, JSON.stringify(data, null, 2));
        res.json({ success: true, message: 'Deleted' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get Group Info
app.get('/api/v1/group/:groupId/info', apiKeyAuth, async (req, res) => {
    try {
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';
        const metadata = await global.bot.groupMetadata(groupId);
        res.json({ success: true, group: { id: metadata.id, subject: metadata.subject, owner: metadata.owner, participants: metadata.participants.length } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Add Members to Group
app.post('/api/v1/group/:groupId/members/add', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';
        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        await global.bot.groupParticipantsUpdate(groupId, jids, 'add');
        res.json({ success: true, added: jids.length });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Remove Members from Group
app.post('/api/v1/group/:groupId/members/remove', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';
        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        await global.bot.groupParticipantsUpdate(groupId, jids, 'remove');
        res.json({ success: true, removed: jids.length });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Stats
app.get('/api/v1/stats', apiKeyAuth, (req, res) => {
    res.json({ success: true, stats: { uptime: process.uptime(), botStatus: 'online', memory: process.memoryUsage().rss / 1024 / 1024 } });
});

// 404
app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// Start API Server
function startApiServer(botInstance) {
    global.bot = botInstance;
    initStorage();

    return new Promise((resolve) => {
        app.listen(API_PORT, () => {
            const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
            const firstKey = apiKeys.keys[0].key;
            
            console.log(chalk.bgGreen(chalk.black(`\n🚀 API SERVER READY\n`)));
            console.log(chalk.cyan(`📍 API URL: http://3.231.107.18:${API_PORT}/api/v1`));
            console.log(chalk.cyan(`🔑 API Key: ${firstKey}\n`));
            resolve();
        });
    });
}

module.exports = { startApiServer };
    res.json({
        success: true,
        status: 'alive',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage()
    });
});

/**
 * API Status & Info
 */
app.get('/api/v1/status', apiKeyAuth, (req, res) => {
    const botInfo = {
        botName: global.botname || 'KNIGHT BOT',
        version: require('./settings').version,
        apiVersion: '1.0.0',
        features: [
            'send-message',
            'bulk-messages',
            'get-status',
            'webhooks',
            'notifications',
            'group-management',
            'contact-management'
        ]
    };
    res.json({
        success: true,
        bot: botInfo,
        apiKey: {
            id: req.apiKey.id,
            name: req.apiKey.name,
            rateLimit: req.apiKey.rateLimit
        }
    });
});

/**
 * Generate new API Key (Admin only - requires master key)
 */
app.post('/api/v1/keys/generate', (req, res) => {
    const masterKey = req.headers['x-master-key'];
    const expectedMaster = process.env.MASTER_KEY || 'master_secret_key_change_this';
    
    if (masterKey !== expectedMaster) {
        return res.status(403).json({
            success: false,
            error: 'Invalid master key'
        });
    }

    const newKey = {
        id: 'key-' + crypto.randomBytes(8).toString('hex'),
        key: generateApiKey(),
        name: req.body.name || 'Unnamed API Key',
        createdAt: new Date().toISOString(),
        active: true,
        rateLimit: req.body.rateLimit || 1000,
        endpoints: req.body.endpoints || '*'
    };

    const apiKeys = JSON.parse(fs.readFileSync(API_KEYS_FILE, 'utf8'));
    apiKeys.keys.push(newKey);
    saveApiKeys(apiKeys);

    console.log(chalk.cyan(`🔑 New API Key generated: ${newKey.id}`));

    res.status(201).json({
        success: true,
        message: 'API Key generated successfully',
        key: newKey.key,
        info: {
            id: newKey.id,
            name: newKey.name,
            createdAt: newKey.createdAt
        },
        warning: 'Save this key securely. It will not be shown again.'
    });
});

// ============ MESSAGE ENDPOINTS ============

/**
 * Send Single WhatsApp Message
 * POST /api/v1/message/send
 */
app.post('/api/v1/message/send', apiKeyAuth, async (req, res) => {
    try {
        const { jid, message, type = 'text', mediaUrl, caption } = req.body;

        if (!jid || !message) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: jid, message'
            });
        }

        // Normalize JID
        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';

        // Send message
        const messageData = type === 'text' 
            ? { text: message }
            : { text: message };

        const sentMsg = await global.bot.sendMessage(normalizedJid, messageData);

        console.log(chalk.green(`✉️  Message sent to ${normalizedJid}`));

        res.status(200).json({
            success: true,
            message: 'Message sent successfully',
            messageId: sentMsg.key.id,
            jid: normalizedJid,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error(chalk.red('❌ Send message error:'), error.message);
        res.status(500).json({
            success: false,
            error: 'Failed to send message',
            details: error.message
        });
    }
});

/**
 * Send Bulk Messages
 * POST /api/v1/message/bulk
 */
app.post('/api/v1/message/bulk', apiKeyAuth, async (req, res) => {
    try {
        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid messages array'
            });
        }

        const results = [];
        let success = 0;
        let failed = 0;

        for (const msg of messages) {
            try {
                const normalizedJid = msg.jid.includes('@') ? msg.jid : msg.jid + '@s.whatsapp.net';
                const sentMsg = await global.bot.sendMessage(normalizedJid, { text: msg.message });
                
                results.push({
                    jid: msg.jid,
                    status: 'sent',
                    messageId: sentMsg.key.id
                });
                success++;
            } catch (err) {
                results.push({
                    jid: msg.jid,
                    status: 'failed',
                    error: err.message
                });
                failed++;
            }
        }

        console.log(chalk.cyan(`📨 Bulk message sent: ${success} success, ${failed} failed`));

        res.json({
            success: true,
            total: messages.length,
            successful: success,
            failed: failed,
            results: results
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Bulk message failed',
            details: error.message
        });
    }
});

/**
 * Send OTP Message
 * POST /api/v1/message/otp
 */
app.post('/api/v1/message/otp', apiKeyAuth, async (req, res) => {
    try {
        const { jid, otp, expiryMinutes = 10 } = req.body;

        if (!jid || !otp) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: jid, otp'
            });
        }

        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';
        const message = `🔐 Your OTP: *${otp}*\n\nExpires in ${expiryMinutes} minutes.\n\nDo not share this with anyone.`;

        const sentMsg = await global.bot.sendMessage(normalizedJid, { text: message });

        console.log(chalk.green(`🔐 OTP sent to ${normalizedJid}`));

        res.json({
            success: true,
            message: 'OTP sent successfully',
            messageId: sentMsg.key.id,
            expiresIn: expiryMinutes * 60
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to send OTP',
            details: error.message
        });
    }
});

/**
 * Send Notification
 * POST /api/v1/notification/send
 */
app.post('/api/v1/notification/send', apiKeyAuth, async (req, res) => {
    try {
        const { jid, title, body, type = 'info' } = req.body;

        if (!jid || !body) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: jid, body'
            });
        }

        const normalizedJid = jid.includes('@') ? jid : jid + '@s.whatsapp.net';
        const emoji = {
            info: 'ℹ️',
            warning: '⚠️',
            error: '❌',
            success: '✅'
        }[type] || 'ℹ️';

        const message = `${emoji} *${title || 'Notification'}*\n\n${body}`;

        const sentMsg = await global.bot.sendMessage(normalizedJid, { text: message });

        console.log(chalk.green(`📢 Notification sent to ${normalizedJid}`));

        res.json({
            success: true,
            message: 'Notification sent successfully',
            messageId: sentMsg.key.id
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to send notification',
            details: error.message
        });
    }
});

// ============ STATUS & RECEIPT ENDPOINTS ============

/**
 * Get Message Status
 * GET /api/v1/message/:messageId/status
 */
app.get('/api/v1/message/:messageId/status', apiKeyAuth, (req, res) => {
    try {
        // Mock status - in production, track actual message status
        const status = 'delivered'; // Could be: pending, sent, delivered, read, failed
        
        res.json({
            success: true,
            messageId: req.params.messageId,
            status: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get message status',
            details: error.message
        });
    }
});

/**
 * Get Message Receipts
 * GET /api/v1/receipts
 */
app.get('/api/v1/receipts', apiKeyAuth, (req, res) => {
    try {
        // Return mock receipt data - integrate with actual store
        const receipts = [
            {
                messageId: 'msg_123',
                jid: '919876543210@s.whatsapp.net',
                status: 'delivered',
                timestamp: new Date().toISOString()
            }
        ];

        res.json({
            success: true,
            receipts: receipts,
            total: receipts.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get receipts',
            details: error.message
        });
    }
});

// ============ WEBHOOK ENDPOINTS ============

/**
 * Register Webhook
 * POST /api/v1/webhooks/register
 */
app.post('/api/v1/webhooks/register', apiKeyAuth, (req, res) => {
    try {
        const { url, events = ['message', 'status'], name } = req.body;

        if (!url) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field: url'
            });
        }

        const webhook = {
            id: 'webhook_' + crypto.randomBytes(8).toString('hex'),
            url: url,
            events: events,
            name: name || 'Webhook',
            apiKeyId: req.apiKey.id,
            createdAt: new Date().toISOString(),
            active: true
        };

        const webhooks = initializeWebhooksStorage();
        webhooks.webhooks.push(webhook);
        saveWebhooks(webhooks);

        console.log(chalk.cyan(`🔗 Webhook registered: ${webhook.id}`));

        res.status(201).json({
            success: true,
            message: 'Webhook registered successfully',
            webhookId: webhook.id,
            url: url,
            events: events
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to register webhook',
            details: error.message
        });
    }
});

/**
 * Get Webhooks
 * GET /api/v1/webhooks
 */
app.get('/api/v1/webhooks', apiKeyAuth, (req, res) => {
    try {
        const webhooks = initializeWebhooksStorage();
        const userWebhooks = webhooks.webhooks.filter(w => w.apiKeyId === req.apiKey.id);

        res.json({
            success: true,
            webhooks: userWebhooks,
            total: userWebhooks.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get webhooks',
            details: error.message
        });
    }
});

/**
 * Delete Webhook
 * DELETE /api/v1/webhooks/:webhookId
 */
app.delete('/api/v1/webhooks/:webhookId', apiKeyAuth, (req, res) => {
    try {
        let webhooks = initializeWebhooksStorage();
        const webhook = webhooks.webhooks.find(w => w.id === req.params.webhookId && w.apiKeyId === req.apiKey.id);

        if (!webhook) {
            return res.status(404).json({
                success: false,
                error: 'Webhook not found'
            });
        }

        webhooks.webhooks = webhooks.webhooks.filter(w => w.id !== req.params.webhookId);
        saveWebhooks(webhooks);

        res.json({
            success: true,
            message: 'Webhook deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to delete webhook',
            details: error.message
        });
    }
});

/**
 * Trigger Test Webhook
 * POST /api/v1/webhooks/:webhookId/test
 */
app.post('/api/v1/webhooks/:webhookId/test', apiKeyAuth, async (req, res) => {
    try {
        const webhooks = initializeWebhooksStorage();
        const webhook = webhooks.webhooks.find(w => w.id === req.params.webhookId && w.apiKeyId === req.apiKey.id);

        if (!webhook) {
            return res.status(404).json({
                success: false,
                error: 'Webhook not found'
            });
        }

        const testPayload = {
            event: 'test',
            timestamp: new Date().toISOString(),
            data: { message: 'This is a test webhook' }
        };

        try {
            await axios.post(webhook.url, testPayload, { timeout: 5000 });
            res.json({
                success: true,
                message: 'Test webhook delivered successfully'
            });
        } catch (err) {
            res.json({
                success: false,
                message: 'Test webhook delivery failed',
                error: err.message
            });
        }

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to test webhook',
            details: error.message
        });
    }
});

// ============ GROUP MANAGEMENT ENDPOINTS ============

/**
 * Get Group Info
 * GET /api/v1/group/:groupId/info
 */
app.get('/api/v1/group/:groupId/info', apiKeyAuth, async (req, res) => {
    try {
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';
        
        const groupMetadata = await global.bot.groupMetadata(groupId);

        res.json({
            success: true,
            group: {
                id: groupMetadata.id,
                subject: groupMetadata.subject,
                owner: groupMetadata.owner,
                participants: groupMetadata.participants.length,
                creation: groupMetadata.creation,
                desc: groupMetadata.desc || 'No description'
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get group info',
            details: error.message
        });
    }
});

/**
 * Add Member to Group
 * POST /api/v1/group/:groupId/members/add
 */
app.post('/api/v1/group/:groupId/members/add', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';

        if (!Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid numbers array'
            });
        }

        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        const result = await global.bot.groupParticipantsUpdate(groupId, jids, 'add');

        console.log(chalk.green(`👥 Added ${jids.length} members to group`));

        res.json({
            success: true,
            message: 'Members added successfully',
            added: jids.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to add members',
            details: error.message
        });
    }
});

/**
 * Remove Member from Group
 * POST /api/v1/group/:groupId/members/remove
 */
app.post('/api/v1/group/:groupId/members/remove', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';

        if (!Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid numbers array'
            });
        }

        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        const result = await global.bot.groupParticipantsUpdate(groupId, jids, 'remove');

        res.json({
            success: true,
            message: 'Members removed successfully',
            removed: jids.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to remove members',
            details: error.message
        });
    }
});

/**
 * Promote Member to Admin
 * POST /api/v1/group/:groupId/members/promote
 */
app.post('/api/v1/group/:groupId/members/promote', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';

        if (!Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid numbers array'
            });
        }

        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        await global.bot.groupParticipantsUpdate(groupId, jids, 'promote');

        res.json({
            success: true,
            message: 'Members promoted successfully',
            promoted: jids.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to promote members',
            details: error.message
        });
    }
});

/**
 * Demote Admin to Member
 * POST /api/v1/group/:groupId/members/demote
 */
app.post('/api/v1/group/:groupId/members/demote', apiKeyAuth, async (req, res) => {
    try {
        const { numbers } = req.body;
        const groupId = req.params.groupId.includes('@') ? req.params.groupId : req.params.groupId + '@g.us';

        if (!Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Invalid numbers array'
            });
        }

        const jids = numbers.map(n => (n.includes('@') ? n : n + '@s.whatsapp.net'));
        await global.bot.groupParticipantsUpdate(groupId, jids, 'demote');

        res.json({
            success: true,
            message: 'Members demoted successfully',
            demoted: jids.length
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to demote members',
            details: error.message
        });
    }
});

// ============ CONTACT MANAGEMENT ============

/**
 * Get Contact Info
 * GET /api/v1/contact/:jid
 */
app.get('/api/v1/contact/:jid', apiKeyAuth, async (req, res) => {
    try {
        const jid = req.params.jid.includes('@') ? req.params.jid : req.params.jid + '@s.whatsapp.net';

        // Mock contact info - integrate with actual store
        const contact = {
            jid: jid,
            number: jid.replace('@s.whatsapp.net', ''),
            name: 'Contact Name',
            status: 'active',
            lastSeen: new Date().toISOString()
        };

        res.json({
            success: true,
            contact: contact
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get contact info',
            details: error.message
        });
    }
});

// ============ BOT STATISTICS ============

/**
 * Get Bot Statistics
 * GET /api/v1/stats
 */
app.get('/api/v1/stats', apiKeyAuth, (req, res) => {
    try {
        const stats = {
            uptime: process.uptime(),
            memoryUsage: process.memoryUsage(),
            botStatus: 'online',
            messagesProcessed: 0, // Track in index.js
            apiVersion: '1.0.0',
            timestamp: new Date().toISOString()
        };

        res.json({
            success: true,
            stats: stats
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Failed to get statistics',
            details: error.message
        });
    }
});

// ============ ERROR HANDLING ============
app.use(errorHandler);

// ============ 404 HANDLER ============
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        path: req.path,
        method: req.method
    });
});

// ============ START API SERVER ============
function startApiServer(botInstance) {
    global.bot = botInstance;

    // Initialize storage
    initializeApiKeysStorage();
    initializeWebhooksStorage();

    return new Promise((resolve) => {
        app.listen(API_PORT, () => {
            console.log(chalk.bgGreen(chalk.black(`\n\n🚀 API SERVER STARTED\n`)));
            console.log(chalk.cyan(`📍 API URL: http://3.231.107.18:${API_PORT}`));
            console.log(chalk.cyan(`🔑 API Keys stored at: ${API_KEYS_FILE}`));
            console.log(chalk.yellow(`\n📚 Available Endpoints:`));
            console.log(chalk.yellow(`   GET  /api/v1/health              - Health check (no auth)`));
            console.log(chalk.yellow(`   POST /api/v1/message/send        - Send WhatsApp message`));
            console.log(chalk.yellow(`   POST /api/v1/message/bulk        - Send bulk messages`));
            console.log(chalk.yellow(`   POST /api/v1/message/otp         - Send OTP`));
            console.log(chalk.yellow(`   POST /api/v1/notification/send   - Send notification`));
            console.log(chalk.yellow(`   GET  /api/v1/message/:id/status  - Get message status`));
            console.log(chalk.yellow(`   GET  /api/v1/receipts            - Get message receipts`));
            console.log(chalk.yellow(`   POST /api/v1/webhooks/register   - Register webhook`));
            console.log(chalk.yellow(`   GET  /api/v1/webhooks            - List webhooks`));
            console.log(chalk.yellow(`   POST /api/v1/webhooks/:id/test   - Test webhook`));
            console.log(chalk.yellow(`   GET  /api/v1/group/:id/info      - Get group info`));
            console.log(chalk.yellow(`   POST /api/v1/group/:id/members/add      - Add members`));
            console.log(chalk.yellow(`   POST /api/v1/group/:id/members/remove   - Remove members`));
            console.log(chalk.yellow(`   GET  /api/v1/stats               - Bot statistics`));
            console.log(chalk.yellow(`\n✅ Auth: Include header X-API-Key: <your-key>\n\n`));
            resolve();
        });
    });
}

module.exports = { startApiServer };
