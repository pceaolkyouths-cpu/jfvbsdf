# 🚀 WhatsApp Bot API Documentation
## Integration with Billex Billing System

### 📋 Overview

The WhatsApp Bot now includes a **secure REST API** that allows your Billex Billing system to:
- Send OTP/verification codes
- Send payment receipts
- Send notifications
- Manage groups
- Track message status
- Receive webhooks for incoming messages

---

## 🔧 Setup Instructions

### 1. Environment Configuration

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env`:
```
BOT_NAME=KNIGHT BOT
BOT_OWNER=Your Name
OWNER_NUMBER=919876543210

# API Server
API_PORT=3000
API_HOST=0.0.0.0

# Security - CHANGE THIS!
MASTER_KEY=your_super_secret_master_key_here

# VPS Configuration
VPS_IP=3.231.107.18
VPS_DOMAIN=your-domain.com
```

### 2. Install Dependencies

Ensure all packages are installed (most already included):

```bash
npm install express axios dotenv
```

### 3. Start the Bot

```bash
npm start
# or optimized mode
npm run start:optimized
```

The API server will start automatically when the bot connects.

---

## 🔐 Authentication

All API endpoints (except `/health`) require authentication via **API Key**.

### Getting Your First API Key

1. **Default API Key is auto-generated** - Check `data/api_keys.json`
2. **Generate new keys** using the master key:

```bash
curl -X POST http://3.231.107.18:3000/api/v1/keys/generate \
  -H "X-Master-Key: your_super_secret_master_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Billex Billing Integration",
    "rateLimit": 5000,
    "endpoints": "*"
  }'
```

Response:
```json
{
  "success": true,
  "key": "sk_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
  "info": {
    "id": "key-abc123def456",
    "name": "Billex Billing Integration",
    "createdAt": "2026-05-12T10:30:00.000Z"
  }
}
```

### Using API Keys

Include the API key in every request:

```bash
# Method 1: Header
curl -H "X-API-Key: sk_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"

# Method 2: Bearer Token
curl -H "Authorization: Bearer sk_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
```

---

## 📚 API Endpoints

### Base URL
```
http://3.231.107.18:3000/api/v1
```

### Health Check (No Auth Required)
```bash
GET /health

curl http://3.231.107.18:3000/api/v1/health
```

**Response:**
```json
{
  "success": true,
  "status": "alive",
  "timestamp": "2026-05-12T10:30:00.000Z",
  "uptime": 3600.5,
  "memory": {
    "rss": 52428800,
    "external": 1048576
  }
}
```

---

## 💬 Message Endpoints

### Send Single Message

```bash
POST /message/send

curl -X POST http://3.231.107.18:3000/api/v1/message/send \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "message": "Hello from Billex!",
    "type": "text"
  }'
```

**Request Body:**
```json
{
  "jid": "919876543210",           // Phone number or JID (919876543210@s.whatsapp.net)
  "message": "Your message text",
  "type": "text"                    // Currently supports: text
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message sent successfully",
  "messageId": "BAE5123456789",
  "jid": "919876543210@s.whatsapp.net",
  "timestamp": "2026-05-12T10:30:00.000Z"
}
```

---

### Send Bulk Messages

```bash
POST /message/bulk

curl -X POST http://3.231.107.18:3000/api/v1/message/bulk \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "jid": "919876543210",
        "message": "Payment received - Amount: ₹500"
      },
      {
        "jid": "918765432109",
        "message": "Invoice #INV-2026-001 attached"
      }
    ]
  }'
```

**Request Body:**
```json
{
  "messages": [
    {
      "jid": "919876543210",
      "message": "Your message"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "total": 2,
  "successful": 2,
  "failed": 0,
  "results": [
    {
      "jid": "919876543210",
      "status": "sent",
      "messageId": "BAE5123456789"
    }
  ]
}
```

---

### Send OTP (One-Time Password)

**Perfect for Billex verification:**

```bash
POST /message/otp

curl -X POST http://3.231.107.18:3000/api/v1/message/otp \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "otp": "123456",
    "expiryMinutes": 10
  }'
```

**Request Body:**
```json
{
  "jid": "919876543210",
  "otp": "123456",
  "expiryMinutes": 10    // Optional, default 10
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "messageId": "BAE5123456789",
  "expiresIn": 600
}
```

**Sent Message Format:**
```
🔐 Your OTP: *123456*

Expires in 10 minutes.

Do not share this with anyone.
```

---

### Send Notification

```bash
POST /notification/send

curl -X POST http://3.231.107.18:3000/api/v1/notification/send \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "title": "Payment Receipt",
    "body": "Your payment of ₹500 has been received",
    "type": "success"
  }'
```

**Request Body:**
```json
{
  "jid": "919876543210",
  "title": "Payment Receipt",
  "body": "Your payment of ₹500 has been received",
  "type": "success"           // info, warning, error, success
}
```

**Types & Emojis:**
- `info` → ℹ️
- `warning` → ⚠️
- `error` → ❌
- `success` → ✅

---

## 📊 Status & Receipts

### Get Message Status

```bash
GET /message/:messageId/status

curl http://3.231.107.18:3000/api/v1/message/BAE5123456789/status \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "messageId": "BAE5123456789",
  "status": "delivered",        // pending, sent, delivered, read, failed
  "timestamp": "2026-05-12T10:30:00.000Z"
}
```

### Get All Receipts

```bash
GET /receipts

curl http://3.231.107.18:3000/api/v1/receipts \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "receipts": [
    {
      "messageId": "msg_123",
      "jid": "919876543210@s.whatsapp.net",
      "status": "delivered",
      "timestamp": "2026-05-12T10:30:00.000Z"
    }
  ],
  "total": 1
}
```

---

## 🔗 Webhook Management

### Register Webhook

```bash
POST /webhooks/register

curl -X POST http://3.231.107.18:3000/api/v1/webhooks/register \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-billing-system.com/webhooks/whatsapp",
    "events": ["message", "status", "error"],
    "name": "Billex Payment Notifications"
  }'
```

**Request Body:**
```json
{
  "url": "https://your-billing-system.com/webhooks/whatsapp",
  "events": ["message", "status", "error"],      // Optional
  "name": "Webhook name"                         // Optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "Webhook registered successfully",
  "webhookId": "webhook_abc123def456",
  "url": "https://your-billing-system.com/webhooks/whatsapp",
  "events": ["message", "status", "error"]
}
```

---

### List Your Webhooks

```bash
GET /webhooks

curl http://3.231.107.18:3000/api/v1/webhooks \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "webhooks": [
    {
      "id": "webhook_abc123def456",
      "url": "https://your-billing-system.com/webhooks/whatsapp",
      "events": ["message", "status"],
      "name": "Billex Notifications",
      "active": true,
      "createdAt": "2026-05-12T10:30:00.000Z"
    }
  ],
  "total": 1
}
```

---

### Test Webhook

```bash
POST /webhooks/:webhookId/test

curl -X POST http://3.231.107.18:3000/api/v1/webhooks/webhook_abc123def456/test \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "message": "Test webhook delivered successfully"
}
```

---

### Delete Webhook

```bash
DELETE /webhooks/:webhookId

curl -X DELETE http://3.231.107.18:3000/api/v1/webhooks/webhook_abc123def456 \
  -H "X-API-Key: sk_your_key_here"
```

---

## 👥 Group Management

### Get Group Info

```bash
GET /group/:groupId/info

curl http://3.231.107.18:3000/api/v1/group/120363161513685998-1234567890@g.us/info \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "group": {
    "id": "120363161513685998-1234567890@g.us",
    "subject": "Billex Support",
    "owner": "919876543210@s.whatsapp.net",
    "participants": 45,
    "creation": 1620000000,
    "desc": "Support group for Billex customers"
  }
}
```

---

### Add Members to Group

```bash
POST /group/:groupId/members/add

curl -X POST http://3.231.107.18:3000/api/v1/group/120363161513685998-1234567890@g.us/members/add \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": ["919876543210", "918765432109", "917654321098"]
  }'
```

---

### Remove Members from Group

```bash
POST /group/:groupId/members/remove

curl -X POST http://3.231.107.18:3000/api/v1/group/120363161513685998-1234567890@g.us/members/remove \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": ["919876543210"]
  }'
```

---

### Promote to Admin

```bash
POST /group/:groupId/members/promote

curl -X POST http://3.231.107.18:3000/api/v1/group/120363161513685998-1234567890@g.us/members/promote \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": ["919876543210"]
  }'
```

---

### Demote from Admin

```bash
POST /group/:groupId/members/demote

curl -X POST http://3.231.107.18:3000/api/v1/group/120363161513685998-1234567890@g.us/members/demote \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "numbers": ["919876543210"]
  }'
```

---

## 👤 Contact Management

### Get Contact Info

```bash
GET /contact/:jid

curl http://3.231.107.18:3000/api/v1/contact/919876543210 \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "contact": {
    "jid": "919876543210@s.whatsapp.net",
    "number": "919876543210",
    "name": "Customer Name",
    "status": "active",
    "lastSeen": "2026-05-12T10:30:00.000Z"
  }
}
```

---

## 📈 Bot Statistics

### Get Bot Stats

```bash
GET /stats

curl http://3.231.107.18:3000/api/v1/stats \
  -H "X-API-Key: sk_your_key_here"
```

**Response:**
```json
{
  "success": true,
  "stats": {
    "uptime": 86400.5,
    "memoryUsage": {
      "rss": 52428800,
      "heapUsed": 31457280
    },
    "botStatus": "online",
    "messagesProcessed": 5000,
    "apiVersion": "1.0.0",
    "timestamp": "2026-05-12T10:30:00.000Z"
  }
}
```

---

## 🔗 Integration Examples

### Example 1: Send Payment Receipt via Billex

```python
import requests
import json

API_KEY = "sk_your_key_here"
API_URL = "http://3.231.107.18:3000/api/v1"

def send_payment_receipt(phone, amount, invoice_id):
    payload = {
        "jid": phone,
        "title": "Payment Receipt",
        "body": f"Payment of ₹{amount} received.\nInvoice: {invoice_id}",
        "type": "success"
    }
    
    headers = {
        "X-API-Key": API_KEY,
        "Content-Type": "application/json"
    }
    
    response = requests.post(
        f"{API_URL}/notification/send",
        json=payload,
        headers=headers
    )
    
    return response.json()

# Usage
result = send_payment_receipt("919876543210", 500, "INV-2026-001")
print(result)
```

---

### Example 2: Send OTP for Verification

```javascript
const axios = require('axios');

const API_KEY = "sk_your_key_here";
const API_URL = "http://3.231.107.18:3000/api/v1";

async function sendOTP(phone, otp) {
  try {
    const response = await axios.post(
      `${API_URL}/message/otp`,
      {
        jid: phone,
        otp: otp,
        expiryMinutes: 10
      },
      {
        headers: {
          "X-API-Key": API_KEY,
          "Content-Type": "application/json"
        }
      }
    );
    
    return response.data;
  } catch (error) {
    console.error("Failed to send OTP:", error.message);
  }
}

// Usage
sendOTP("919876543210", "123456").then(console.log);
```

---

### Example 3: Register Webhook for Incoming Messages

```bash
curl -X POST http://3.231.107.18:3000/api/v1/webhooks/register \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://billing.example.com/api/webhooks/whatsapp",
    "events": ["message", "status"],
    "name": "Billing System Webhook"
  }'
```

**In your Billex backend (Express example):**

```javascript
app.post('/api/webhooks/whatsapp', (req, res) => {
  const { event, data, timestamp } = req.body;
  
  console.log(`Received event: ${event}`);
  console.log(`Message from: ${data.from}`);
  console.log(`Content: ${data.body}`);
  
  // Process the incoming message
  // e.g., update payment status, send acknowledgment, etc.
  
  res.json({ success: true, message: "Webhook received" });
});
```

---

## 🚀 Deployment on VPS

### 1. SSH into your VPS

```bash
ssh root@3.231.107.18
```

### 2. Clone/Upload the bot

```bash
cd /home
git clone <your-repo> knightbot
cd knightbot
npm install
```

### 3. Create systemd service

```bash
sudo nano /etc/systemd/system/knightbot.service
```

**Content:**
```ini
[Unit]
Description=KnightBot WhatsApp Service
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/home/knightbot
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=10
Environment="NODE_ENV=production"

[Install]
WantedBy=multi-user.target
```

### 4. Enable and start service

```bash
sudo systemctl enable knightbot
sudo systemctl start knightbot
sudo systemctl status knightbot
```

### 5. View logs

```bash
sudo journalctl -u knightbot -f
```

---

## 🔒 Security Best Practices

1. **Change Master Key** - Set `MASTER_KEY` in `.env` to a strong random value
2. **Use API Keys** - Never use master key in client requests
3. **HTTPS Only** - Use SSL certificate (Let's Encrypt)
4. **Rate Limiting** - Set appropriate `rateLimit` per API key
5. **Firewall** - Restrict API access to your Billex servers
6. **Rotate Keys** - Generate new keys periodically
7. **Webhook Validation** - Verify webhook signatures (implement HMAC)

---

## 📞 Support & Troubleshooting

### API Not Starting?

```bash
# Check if port 3000 is in use
netstat -tulpn | grep 3000

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### API Key Issues?

```bash
# Check stored keys
cat data/api_keys.json

# Regenerate keys file
rm data/api_keys.json
npm start  # Will create new default key
```

### Message Not Sending?

- Verify phone number format (without +, with country code)
- Check bot connection status at `/health`
- Ensure API key is active and valid

---

## 📝 Keep-Alive (P2 Function)

The API includes automatic keep-alive:

- **Health endpoint**: Check every 30 seconds from your Billex system
- **Bot auto-reconnect**: If disconnected, bot reconnects automatically
- **Memory monitoring**: Auto-restart if RAM exceeds 400MB

**Monitor health:**

```bash
while true; do
  curl http://3.231.107.18:3000/api/v1/health
  sleep 30
done
```

---

## ✅ You're All Set!

Your WhatsApp Bot API is ready for integration with Billex Billing System. Start sending messages, OTPs, and notifications right away!

**Need help?** Check the logs or create an issue in your repository.
