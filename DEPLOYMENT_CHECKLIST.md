# 📋 Deployment Checklist & Summary

## KnightBot API for Billex Billing - Complete Setup

---

## ✅ Pre-Deployment Checklist

### Environment Setup
- [ ] Node.js >= 18 installed
- [ ] npm installed
- [ ] VPS IP: `3.231.107.18` verified
- [ ] SSH access to VPS confirmed

### Code Preparation
- [ ] `.env.example` copied to `.env`
- [ ] `OWNER_NUMBER` set in `.env` (format: 919876543210)
- [ ] `MASTER_KEY` set to strong password
- [ ] `API_PORT` set to 3000
- [ ] All dependencies installed: `npm install`

### Bot Configuration
- [ ] Bot name set in `settings.js`
- [ ] Owner number configured
- [ ] WhatsApp pairing code obtained
- [ ] Session folder initialized after first run

### API Security
- [ ] Master key changed from default
- [ ] API key generated and saved
- [ ] API key stored securely (not in git)
- [ ] Webhook URLs use HTTPS
- [ ] Firewall configured to restrict API access

---

## 📦 Files Created/Modified

### New Files Added

```
✅ api.js                      - Main API server (Express)
✅ .env.example                - Configuration template
✅ BILLEX_INTEGRATION.js       - Integration class & examples
✅ API_DOCUMENTATION.md        - Complete API reference
✅ QUICK_START.md              - Quick start guide
✅ DEPLOYMENT_CHECKLIST.md     - This file
✅ setup-api.js                - Interactive setup script
```

### Modified Files

```
✅ index.js                    - Added API import & startup
   - Imported api.js module
   - Added apiStarted flag
   - Added API server startup on bot connection
   - Integrated dotenv for environment variables
```

---

## 🚀 Deployment Steps

### Step 1: Upload to VPS

```bash
# On your local machine
cd /path/to/knightbot
tar -czf knightbot.tar.gz .

# Upload to VPS
scp knightbot.tar.gz root@3.231.107.18:/home/

# SSH into VPS
ssh root@3.231.107.18

# Extract and setup
cd /home
tar -xzf knightbot.tar.gz
cd knightbot
npm install
```

### Step 2: Configure Environment

```bash
# Copy example env
cp .env.example .env

# Edit configuration
nano .env

# Key variables to update:
# OWNER_NUMBER=919876543210
# MASTER_KEY=your_strong_password_here
# VPS_IP=3.231.107.18
```

### Step 3: Test Locally

```bash
# Start bot (will prompt for WhatsApp pairing)
node index.js

# When bot connects, API will start on port 3000
# Test in another terminal
curl http://localhost:3000/api/v1/health
```

### Step 4: Setup Systemd Service

```bash
# Create service file
sudo nano /etc/systemd/system/knightbot.service

# Paste this content:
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

# Save and exit (Ctrl+X, Y, Enter)
```

### Step 5: Enable & Start Service

```bash
# Reload systemd
sudo systemctl daemon-reload

# Enable auto-start
sudo systemctl enable knightbot

# Start service
sudo systemctl start knightbot

# Verify status
sudo systemctl status knightbot

# View logs
sudo journalctl -u knightbot -f
```

### Step 6: Verify API

```bash
# Health check (no auth)
curl http://3.231.107.18:3000/api/v1/health

# Get stats (with API key)
curl http://3.231.107.18:3000/api/v1/stats \
  -H "X-API-Key: sk_your_key_here"
```

---

## 🔑 Getting API Keys

### First API Key (Auto-generated)

```bash
# After first run, check:
cat data/api_keys.json

# Output:
{
  "keys": [
    {
      "id": "billex-billing-key-001",
      "key": "sk_a1b2c3d4e5f6...",  # <-- Use this
      "name": "Billex Billing System",
      "active": true,
      "rateLimit": 1000
    }
  ]
}
```

### Generate New Keys

```bash
curl -X POST http://3.231.107.18:3000/api/v1/keys/generate \
  -H "X-Master-Key: your_master_password" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Billex Payment Service",
    "rateLimit": 5000,
    "endpoints": "*"
  }'
```

---

## 🔗 API Endpoints (Quick Reference)

```
BASE URL: http://3.231.107.18:3000/api/v1

Health & Status:
  GET  /health                           (No auth)
  GET  /status                           (With auth)
  GET  /stats                            (With auth)

Messages:
  POST /message/send                     Send single message
  POST /message/bulk                     Send bulk messages
  POST /message/otp                      Send OTP

Notifications:
  POST /notification/send                Send notification

Status & Receipts:
  GET  /message/:id/status               Get message status
  GET  /receipts                         Get all receipts

Webhooks:
  POST /webhooks/register                Register webhook
  GET  /webhooks                         List webhooks
  POST /webhooks/:id/test                Test webhook
  DELETE /webhooks/:id                   Delete webhook

Groups:
  GET  /group/:id/info                   Get group info
  POST /group/:id/members/add            Add members
  POST /group/:id/members/remove         Remove members
  POST /group/:id/members/promote        Promote to admin
  POST /group/:id/members/demote         Demote from admin

Contacts:
  GET  /contact/:jid                     Get contact info

Keys:
  POST /keys/generate                    Generate API key
```

---

## 📊 Integration Points for Billex

### 1. Payment Notifications
```javascript
POST /notification/send
When: Payment received in Billex
Data: Amount, Invoice ID, Date
```

### 2. OTP Verification
```javascript
POST /message/otp
When: User login/signup
Data: OTP code, Expiry time
```

### 3. Invoice Delivery
```javascript
POST /message/send
When: Invoice generated
Data: Invoice details, PDF link
```

### 4. Payment Reminders
```javascript
POST /notification/send
When: Invoice due/overdue
Data: Invoice ID, Amount, Days overdue
```

### 5. Incoming Customer Messages
```
WEBHOOK: /webhooks/register
When: Customer replies to message
Data: Customer JID, Message text
```

### 6. Bulk Billing
```javascript
POST /message/bulk
When: Batch process required
Data: Array of JID+message pairs
```

---

## 🛡️ Security Configuration

### API Key Rotation Schedule
- [ ] Generate new key every 30 days
- [ ] Revoke old key after transition
- [ ] Store keys in secure vault (not hardcoded)
- [ ] Use different keys for different services

### Network Security
- [ ] Enable firewall rules:
```bash
sudo ufw allow from YOUR_BILLEX_IP to any port 3000
```

- [ ] Use VPN/tunnel for inter-server communication
- [ ] Implement IP whitelisting
- [ ] Enable HTTPS with SSL certificate

### Monitoring
- [ ] Setup health check cron job
- [ ] Configure alerts for downtime
- [ ] Monitor API rate limits
- [ ] Track message delivery rates

---

## 📈 Performance Optimization

### Recommended Settings

```env
# .env optimization for high load
NODE_ENV=production
NODE_OPTIONS=--max-old-space-size=512 --optimize-for-size

# Start command
npm run start:optimized
```

### Monitoring Memory

```bash
# Check current usage
free -h

# If >80% used, restart:
sudo systemctl restart knightbot
```

### Scaling for High Volume

```bash
# For 1000+ messages/hour, consider:
1. Load balancer (nginx)
2. Multiple bot instances
3. Redis for caching
4. Database for message persistence
5. CDN for webhook delivery
```

---

## 🔄 Backup & Recovery

### Daily Backup

```bash
#!/bin/bash
# save as backup.sh

BACKUP_DIR="/home/backups"
mkdir -p $BACKUP_DIR

# Backup data folder
tar -czf $BACKUP_DIR/knightbot-$(date +%Y%m%d).tar.gz \
  /home/knightbot/data

# Keep only last 30 days
find $BACKUP_DIR -mtime +30 -delete
```

**Add to crontab:**
```bash
# Run daily at 2 AM
0 2 * * * /home/backups/backup.sh
```

### Recovery Procedure

```bash
# Restore from backup
tar -xzf backup-20260512.tar.gz -C /home/knightbot/

# Restart service
sudo systemctl restart knightbot
```

---

## 🐛 Troubleshooting Guide

### Issue: API Not Starting

**Solution:**
```bash
# Check port availability
netstat -tulpn | grep 3000

# If port in use:
lsof -ti:3000 | xargs kill -9
```

### Issue: WhatsApp Connection Failed

**Solution:**
```bash
# Remove old session and restart
rm -rf session/
node index.js

# Scan QR code or enter pairing code
```

### Issue: Messages Not Sending

**Solution:**
```bash
# Verify phone number format (no +)
# Check API key is active
cat data/api_keys.json

# Check bot stats
curl http://3.231.107.18:3000/api/v1/stats \
  -H "X-API-Key: sk_your_key"
```

### Issue: High Memory Usage

**Solution:**
```bash
# Restart service
sudo systemctl restart knightbot

# Or manually:
kill $(lsof -ti:3000)
npm run start:optimized
```

---

## 📞 Support Resources

### Documentation Files
- `API_DOCUMENTATION.md` - Complete API reference
- `QUICK_START.md` - 5-minute setup guide
- `BILLEX_INTEGRATION.js` - Integration examples

### Useful Commands

```bash
# Check bot status
sudo systemctl status knightbot

# View logs (real-time)
sudo journalctl -u knightbot -f

# View last 100 lines
sudo journalctl -u knightbot -n 100

# Restart service
sudo systemctl restart knightbot

# Stop service
sudo systemctl stop knightbot

# Start service
sudo systemctl start knightbot
```

---

## ✅ Post-Deployment Checklist

- [ ] Bot connected successfully
- [ ] API server started on port 3000
- [ ] Health endpoint responding
- [ ] API key generated and tested
- [ ] First message sent successfully
- [ ] OTP tested
- [ ] Webhook registered
- [ ] Incoming messages received
- [ ] Systemd service configured
- [ ] Backup strategy implemented
- [ ] Monitoring setup (health checks)
- [ ] Documentation shared with team
- [ ] Security review completed

---

## 📊 Launch Readiness

### Pre-Launch Questions

- [ ] Is VPS IP `3.231.107.18` confirmed?
- [ ] Is `MASTER_KEY` changed from default?
- [ ] Are API keys stored securely?
- [ ] Is webhook URL HTTPS?
- [ ] Are firewall rules configured?
- [ ] Is backup strategy in place?
- [ ] Is monitoring/alerting setup?
- [ ] Have all team members been trained?
- [ ] Is incident response plan documented?
- [ ] Are logs being archived?

### Go-Live Steps

1. **48 hours before:** Final testing with full Billex system
2. **24 hours before:** Backup all data, verify recovery
3. **4 hours before:** Deploy to production, verify all endpoints
4. **2 hours before:** Test with sample transactions
5. **Go live:** Enable in Billex billing system
6. **Post-launch:** Monitor for 24 hours closely

---

## 🎉 You're Ready!

The KnightBot API is now ready for integration with Billex Billing System.

**Next Actions:**
1. Follow deployment steps above
2. Run `node setup-api.js` for guided setup
3. Test each endpoint thoroughly
4. Integrate with Billex application
5. Monitor and optimize as needed

**Questions?** Refer to documentation or check logs.

**Good luck with your launch! 🚀**
