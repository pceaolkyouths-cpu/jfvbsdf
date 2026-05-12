# 🚀 KnightBot API - Quick Start Guide

## For Billex Billing Integration on VPS (3.231.107.18)

---

## 5-Minute Setup

### Step 1: Prepare Environment

```bash
# Copy environment template
cp .env.example .env

# Edit configuration
nano .env
```

**Key settings to configure:**
```
OWNER_NUMBER=919876543210    # Your WhatsApp number
MASTER_KEY=your_secret_key   # Change this!
API_PORT=3000
VPS_IP=3.231.107.18
```

### Step 2: Start the Bot

```bash
# Install dependencies (if not already done)
npm install

# Run the bot
npm start
```

**You should see:**
```
🚀 API SERVER STARTED
📍 API URL: http://3.231.107.18:3000
🔑 API Keys stored at: data/api_keys.json
```

### Step 3: Get Your First API Key

The default API key is auto-generated. View it:

```bash
cat data/api_keys.json
```

**Copy the `key` field** (looks like: `sk_a1b2c3d4e5f6g7h8...`)

### Step 4: Test the API

```bash
# Health check (no auth needed)
curl http://3.231.107.18:3000/api/v1/health

# Send a test message
curl -X POST http://3.231.107.18:3000/api/v1/message/send \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "message": "Test message from Billex!"
  }'
```

---

## Common Integration Tasks

### Task 1: Send Payment Receipt

```bash
curl -X POST http://3.231.107.18:3000/api/v1/notification/send \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "title": "Payment Receipt",
    "body": "Payment of ₹500 received for Invoice INV-2026-001",
    "type": "success"
  }'
```

### Task 2: Send OTP for Login

```bash
curl -X POST http://3.231.107.18:3000/api/v1/message/otp \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "jid": "919876543210",
    "otp": "123456",
    "expiryMinutes": 10
  }'
```

### Task 3: Send Bulk Invoices

```bash
curl -X POST http://3.231.107.18:3000/api/v1/message/bulk \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"jid": "919876543210", "message": "Invoice INV-001"},
      {"jid": "918765432109", "message": "Invoice INV-002"},
      {"jid": "917654321098", "message": "Invoice INV-003"}
    ]
  }'
```

### Task 4: Register Webhook

```bash
curl -X POST http://3.231.107.18:3000/api/v1/webhooks/register \
  -H "X-API-Key: sk_your_key_here" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://billing.example.com/webhooks/whatsapp",
    "events": ["message", "status"],
    "name": "Billex Webhook"
  }'
```

---

## Node.js Integration

### Using the Billex Integration Class

```javascript
const { BillexWhatsAppIntegration } = require('./BILLEX_INTEGRATION');

// Initialize
const billing = new BillexWhatsAppIntegration({
    apiKey: 'sk_your_key_here'
});

// Send payment receipt
await billing.sendPaymentReceipt('919876543210', {
    amount: 500,
    invoiceId: 'INV-2026-001',
    paymentMethod: 'Credit Card',
    timestamp: new Date(),
    customerName: 'John Doe'
});

// Send OTP
await billing.sendOTP('919876543210', '123456', 10);

// Send invoice
await billing.sendInvoice('919876543210', {
    invoiceId: 'INV-2026-001',
    customerName: 'John Doe',
    totalAmount: 500,
    dueDate: '2026-05-20',
    itemCount: 3,
    invoiceUrl: 'https://billing.example.com/invoices/INV-2026-001'
});
```

---

## Python Integration

```python
import requests

API_KEY = "sk_your_key_here"
API_URL = "http://3.231.107.18:3000/api/v1"

def send_message(phone, message):
    headers = {
        "X-API-Key": API_KEY,
        "Content-Type": "application/json"
    }
    
    payload = {
        "jid": phone,
        "message": message
    }
    
    response = requests.post(
        f"{API_URL}/message/send",
        json=payload,
        headers=headers
    )
    
    return response.json()

# Usage
result = send_message("919876543210", "Hello from Billex!")
print(result)
```

---

## PHP Integration

```php
<?php

class BillexWhatsApp {
    private $apiKey = "sk_your_key_here";
    private $apiUrl = "http://3.231.107.18:3000/api/v1";

    public function sendMessage($phone, $message) {
        $headers = [
            "X-API-Key: " . $this->apiKey,
            "Content-Type: application/json"
        ];

        $payload = [
            "jid" => $phone,
            "message" => $message
        ];

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $this->apiUrl . "/message/send");
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        $response = curl_exec($ch);
        curl_close($ch);

        return json_decode($response, true);
    }

    public function sendOTP($phone, $otp) {
        $headers = [
            "X-API-Key: " . $this->apiKey,
            "Content-Type: application/json"
        ];

        $payload = [
            "jid" => $phone,
            "otp" => $otp,
            "expiryMinutes" => 10
        ];

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $this->apiUrl . "/message/otp");
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

        $response = curl_exec($ch);
        curl_close($ch);

        return json_decode($response, true);
    }
}

// Usage
$billex = new BillexWhatsApp();
$result = $billex->sendMessage("919876543210", "Hello!");
print_r($result);
?>
```

---

## Troubleshooting

### ❌ API Not Starting?

```bash
# Check if bot is connected
curl http://3.231.107.18:3000/api/v1/health

# Check if port 3000 is in use
netstat -tulpn | grep 3000

# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

### ❌ Messages Not Sending?

```bash
# Verify API key is valid
cat data/api_keys.json

# Check bot is online
curl http://3.231.107.18:3000/api/v1/stats -H "X-API-Key: sk_your_key"

# Verify phone number format (no +, with country code)
# Example: 919876543210 (not +919876543210)
```

### ❌ Webhook Not Receiving Messages?

```bash
# Test webhook
curl -X POST http://3.231.107.18:3000/api/v1/webhooks/webhook_id/test \
  -H "X-API-Key: sk_your_key_here"

# Check webhook registration
curl http://3.231.107.18:3000/api/v1/webhooks \
  -H "X-API-Key: sk_your_key_here"
```

---

## Production Deployment

### 1. Create Systemd Service

```bash
sudo nano /etc/systemd/system/knightbot.service
```

**Paste this:**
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

### 2. Enable and Start

```bash
sudo systemctl daemon-reload
sudo systemctl enable knightbot
sudo systemctl start knightbot

# Check status
sudo systemctl status knightbot
```

### 3. View Logs

```bash
sudo journalctl -u knightbot -f
```

---

## Monitoring

### Health Check Loop (Keep-Alive)

```bash
#!/bin/bash
# save as check-health.sh

while true; do
    response=$(curl -s http://3.231.107.18:3000/api/v1/health)
    
    if echo $response | grep -q '"success":true'; then
        echo "✅ Bot is healthy at $(date)"
    else
        echo "❌ Bot is down at $(date)"
        # Send alert email or notification
    fi
    
    sleep 300  # Check every 5 minutes
done
```

**Run in background:**
```bash
chmod +x check-health.sh
nohup ./check-health.sh &
```

---

## Security Checklist

- [ ] Changed `MASTER_KEY` in `.env`
- [ ] Generated unique API key for Billex
- [ ] Using HTTPS in production (SSL certificate)
- [ ] Firewall rules: Allow only from Billex servers
- [ ] Webhook URL is HTTPS
- [ ] API keys stored securely (not in code/git)
- [ ] Regular backups of `data/` folder
- [ ] Monitoring API health regularly

---

## Rate Limiting

Each API key has a `rateLimit` setting (default: 1000 requests/hour).

To generate key with custom rate limit:

```bash
curl -X POST http://3.231.107.18:3000/api/v1/keys/generate \
  -H "X-Master-Key: your_master_key" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Billex Limited",
    "rateLimit": 100,
    "endpoints": "message.send,notification.send"
  }'
```

---

## Database Persistence

All messages and data are saved to `data/` folder:

```
data/
├── api_keys.json          # API keys
├── webhooks.json          # Registered webhooks
└── messages.json          # Message history (optional)
```

**Backup regularly:**
```bash
tar -czf backup-$(date +%Y%m%d).tar.gz data/
```

---

## Next Steps

1. ✅ Read `API_DOCUMENTATION.md` for complete reference
2. ✅ Check `BILLEX_INTEGRATION.js` for implementation examples
3. ✅ Test endpoints with Postman or cURL
4. ✅ Integrate with your Billex billing system
5. ✅ Set up monitoring and alerts
6. ✅ Deploy to production with systemd

---

## Support

- 📚 Full API Docs: See `API_DOCUMENTATION.md`
- 💻 Code Examples: See `BILLEX_INTEGRATION.js`
- 🔧 Setup Help: Run `node setup-api.js`
- 📞 Issues: Check logs with `sudo journalctl -u knightbot -f`

**You're all set! Start integrating with Billex! 🎉**
