/**
 * Billex Billing System - WhatsApp Bot API Integration
 * 
 * This file demonstrates how to integrate the KnightBot API
 * with your Billex Billing system for:
 * - Payment receipts
 * - OTP verification
 * - Notifications
 * - Invoice delivery
 */

const axios = require('axios');

class BillexWhatsAppIntegration {
    constructor(config = {}) {
        this.apiUrl = config.apiUrl || 'http://3.231.107.18:3000/api/v1';
        this.apiKey = config.apiKey || process.env.WHATSAPP_API_KEY;
        this.webhookUrl = config.webhookUrl || process.env.WEBHOOK_URL;
        
        if (!this.apiKey) {
            throw new Error('API Key is required. Set WHATSAPP_API_KEY environment variable.');
        }

        this.client = axios.create({
            baseURL: this.apiUrl,
            headers: {
                'X-API-Key': this.apiKey,
                'Content-Type': 'application/json'
            },
            timeout: 10000
        });
    }

    /**
     * Health Check - Verify API is available
     */
    async healthCheck() {
        try {
            const response = await axios.get(`${this.apiUrl}/health`);
            return response.data;
        } catch (error) {
            console.error('❌ API Health Check Failed:', error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send Payment Receipt to Customer
     * Usage: When payment is processed in Billex
     */
    async sendPaymentReceipt(phone, paymentData) {
        try {
            const {
                amount,
                invoiceId,
                paymentMethod,
                timestamp,
                customerName = 'Valued Customer'
            } = paymentData;

            const message = `✅ *Payment Received*

Hi ${customerName},

Your payment of *₹${amount}* has been successfully received.

📋 Invoice ID: ${invoiceId}
💳 Method: ${paymentMethod}
🕐 Date: ${new Date(timestamp).toLocaleDateString()}

Thank you for your business!

Billex Billing System`;

            const response = await this.client.post('/message/send', {
                jid: phone,
                message: message,
                type: 'text'
            });

            console.log(`✉️  Payment receipt sent to ${phone}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send payment receipt:', error.message);
            throw error;
        }
    }

    /**
     * Send OTP for Account Verification
     * Usage: During login/signup in Billex
     */
    async sendOTP(phone, otp, expiryMinutes = 10) {
        try {
            const response = await this.client.post('/message/otp', {
                jid: phone,
                otp: otp,
                expiryMinutes: expiryMinutes
            });

            console.log(`🔐 OTP sent to ${phone}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send OTP:', error.message);
            throw error;
        }
    }

    /**
     * Send Invoice/Bill to Customer
     * Usage: When invoice is generated
     */
    async sendInvoice(phone, invoiceData) {
        try {
            const {
                invoiceId,
                customerName,
                totalAmount,
                dueDate,
                itemCount,
                invoiceUrl
            } = invoiceData;

            const message = `📄 *Invoice Notification*

Hello ${customerName},

Your invoice is ready for download.

📋 Invoice #: ${invoiceId}
💰 Amount: ₹${totalAmount}
📦 Items: ${itemCount}
📅 Due Date: ${dueDate}

Download: ${invoiceUrl}

Questions? Reply to this message.`;

            const response = await this.client.post('/message/send', {
                jid: phone,
                message: message,
                type: 'text'
            });

            console.log(`📄 Invoice sent to ${phone}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send invoice:', error.message);
            throw error;
        }
    }

    /**
     * Send Payment Reminder
     * Usage: For overdue invoices
     */
    async sendPaymentReminder(phone, reminderData) {
        try {
            const {
                invoiceId,
                amount,
                daysOverdue,
                customerName = 'Valued Customer'
            } = reminderData;

            const message = `⚠️ *Payment Reminder*

Hi ${customerName},

This is a friendly reminder that your payment is pending.

📋 Invoice: ${invoiceId}
💰 Amount Due: ₹${amount}
🕐 Overdue by: ${daysOverdue} days

Please make the payment at your earliest convenience.
Payment Link: [Your Payment URL]

Thank you!`;

            const response = await this.client.post('/notification/send', {
                jid: phone,
                title: 'Payment Reminder',
                body: `Invoice ${invoiceId} is overdue by ${daysOverdue} days`,
                type: 'warning'
            });

            console.log(`⚠️  Payment reminder sent to ${phone}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send payment reminder:', error.message);
            throw error;
        }
    }

    /**
     * Send Bulk Invoices/Messages
     * Usage: For batch processing
     */
    async sendBulkMessages(messages) {
        try {
            const response = await this.client.post('/message/bulk', {
                messages: messages
            });

            console.log(`📨 Bulk messages sent: ${response.data.successful}/${response.data.total} successful`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send bulk messages:', error.message);
            throw error;
        }
    }

    /**
     * Get Message Status/Receipt
     * Usage: Track message delivery
     */
    async getMessageStatus(messageId) {
        try {
            const response = await this.client.get(`/message/${messageId}/status`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to get message status:', error.message);
            throw error;
        }
    }

    /**
     * Register Webhook for Incoming Messages
     * Usage: Receive customer replies
     */
    async registerWebhook(webhookUrl) {
        try {
            const response = await this.client.post('/webhooks/register', {
                url: webhookUrl,
                events: ['message', 'status', 'error'],
                name: 'Billex Billing System Webhook'
            });

            console.log(`🔗 Webhook registered: ${response.data.webhookId}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to register webhook:', error.message);
            throw error;
        }
    }

    /**
     * Get All Receipts
     * Usage: Monitor message delivery
     */
    async getReceipts() {
        try {
            const response = await this.client.get('/receipts');
            return response.data;
        } catch (error) {
            console.error('❌ Failed to get receipts:', error.message);
            throw error;
        }
    }

    /**
     * Get Bot Statistics
     * Usage: Monitor API health
     */
    async getBotStats() {
        try {
            const response = await this.client.get('/stats');
            return response.data;
        } catch (error) {
            console.error('❌ Failed to get bot stats:', error.message);
            throw error;
        }
    }

    /**
     * Send Generic Notification
     * Usage: Any custom notification
     */
    async sendNotification(phone, title, body, type = 'info') {
        try {
            const response = await this.client.post('/notification/send', {
                jid: phone,
                title: title,
                body: body,
                type: type  // info, warning, error, success
            });

            console.log(`📢 Notification sent to ${phone}`);
            return response.data;
        } catch (error) {
            console.error('❌ Failed to send notification:', error.message);
            throw error;
        }
    }

    /**
     * Check if Bot is Connected
     */
    async isBotOnline() {
        try {
            const stats = await this.getBotStats();
            return stats.success && stats.stats.botStatus === 'online';
        } catch (error) {
            return false;
        }
    }
}

// ============ EXPRESS WEBHOOK HANDLER ============

/**
 * Express middleware to handle incoming WhatsApp webhooks
 * Add this to your Billex billing system
 */
function createWhatsAppWebhookHandler() {
    return async (req, res) => {
        try {
            const { event, data, timestamp } = req.body;

            console.log(`📨 Webhook received - Event: ${event}`);

            switch (event) {
                case 'message':
                    // Handle incoming message from customer
                    await handleIncomingMessage(data);
                    break;

                case 'status':
                    // Handle message status update
                    await handleStatusUpdate(data);
                    break;

                case 'error':
                    // Handle error event
                    console.error('❌ WhatsApp Error:', data);
                    break;

                default:
                    console.log(`⚠️  Unknown event: ${event}`);
            }

            res.json({ success: true, message: 'Webhook processed' });
        } catch (error) {
            console.error('❌ Webhook handler error:', error.message);
            res.status(500).json({ success: false, error: error.message });
        }
    };
}

async function handleIncomingMessage(data) {
    console.log(`💬 Incoming message from ${data.from}:`);
    console.log(`   Message: ${data.body}`);
    
    // Example: Auto-reply with invoice link
    const integration = new BillexWhatsAppIntegration();
    
    if (data.body.toLowerCase().includes('invoice')) {
        await integration.sendNotification(
            data.from,
            'Invoice Available',
            'Your latest invoice is ready. Download it from your Billex account.',
            'info'
        );
    }
}

function handleStatusUpdate(data) {
    console.log(`📊 Message status update:`);
    console.log(`   Message ID: ${data.messageId}`);
    console.log(`   Status: ${data.status}`);
    console.log(`   Timestamp: ${data.timestamp}`);
    
    // Update your database with delivery status
}

// ============ EXPORT ============

module.exports = {
    BillexWhatsAppIntegration,
    createWhatsAppWebhookHandler
};

// ============ USAGE EXAMPLE ============

if (require.main === module) {
    (async () => {
        try {
            // Initialize integration
            const integration = new BillexWhatsAppIntegration({
                apiKey: process.env.WHATSAPP_API_KEY || 'sk_your_key_here'
            });

            // Check health
            console.log('🔍 Checking API health...');
            const health = await integration.healthCheck();
            console.log('Health:', health);

            // Example: Send payment receipt
            console.log('\n📄 Sending payment receipt...');
            const receipt = await integration.sendPaymentReceipt(
                '919876543210',
                {
                    amount: 500,
                    invoiceId: 'INV-2026-001',
                    paymentMethod: 'Credit Card',
                    timestamp: new Date().toISOString(),
                    customerName: 'John Doe'
                }
            );
            console.log('Result:', receipt);

            // Example: Send OTP
            console.log('\n🔐 Sending OTP...');
            const otp = await integration.sendOTP('919876543210', '123456');
            console.log('Result:', otp);

        } catch (error) {
            console.error('Error:', error.message);
            process.exit(1);
        }
    })();
}
