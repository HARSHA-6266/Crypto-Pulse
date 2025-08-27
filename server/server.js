const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const nodemailer = require('nodemailer');
const { RateLimiterMemory } = require('rate-limiter-flexible');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5176',
    'http://localhost:5173',
    'http://localhost:5174'
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const rateLimiter = new RateLimiterMemory({
  keyGenerator: (req) => req.ip,
  points: 10, // Number of requests
  duration: 60, // Per 60 seconds
});

const rateLimiterMiddleware = (req, res, next) => {
  rateLimiter.consume(req.ip)
    .then(() => next())
    .catch(() => {
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
    });
};

// Email configuration
const createTransporter = () => {
  const emailService = process.env.EMAIL_SERVICE || 'gmail';

  if (emailService === 'gmail') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD // Use App Password for Gmail
      }
    });
  } else if (emailService === 'outlook') {
    return nodemailer.createTransport({
      service: 'outlook',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  } else if (emailService === 'custom') {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  throw new Error(`Unsupported email service: ${emailService}`);
};

// Email templates
const createAlertEmailHTML = (alert) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>🚨 Alert Triggered!</title>
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
      .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
      .alert-box { background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 20px; margin: 20px 0; }
      .price-info { background: #e3f2fd; border: 1px solid #bbdefb; border-radius: 5px; padding: 20px; margin: 20px 0; }
      .button { display: inline-block; background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
      .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
    </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎯 Price Alert Triggered!</h1>
      <p>Your cryptocurrency alert has been activated</p>
    </div>
    <div class="content">
      <div class="alert-box">
        <h2>🚨 Alert Details</h2>
        <p><strong>Cryptocurrency:</strong> ${alert.coin_name} (${alert.coin.toUpperCase()})</p>
        <p><strong>Target Price:</strong> $${parseFloat(alert.target_price).toLocaleString()}</p>
        <p><strong>Current Price:</strong> $${alert.current_price ? parseFloat(alert.current_price).toLocaleString() : 'N/A'}</p>
        <p><strong>Triggered At:</strong> ${new Date().toLocaleString()}</p>
      </div>
      <div class="price-info">
        <h3>📊 What This Means</h3>
        <p>Your price alert has been triggered! The cryptocurrency has reached or exceeded your target price.</p>
        <p>This is a great opportunity to review your investment strategy and make informed decisions.</p>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5176'}/dashboard" class="button">View Dashboard</a>
      </div>
      <div class="footer">
        <p>Best regards,<br /><strong>CryptoAlerts Team</strong></p>
        <p>This is an automated notification. Please do not reply to this email.</p>
      </div>
    </div>
  </div>
</body>
</html>
`;

const createPriceUpdateEmailHTML = (coinName, currentPrice, targetPrice) => {
  const progress = ((currentPrice / targetPrice) * 100).toFixed(1);
  return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>📈 Price Update</title>
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
      .container { max-width: 600px; margin: 0 auto; padding: 20px; }
      .header { background: linear-gradient(135deg, #4caf50 0%, #45a049 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
      .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
      .progress-box { background: #e8f5e8; border: 1px solid #c8e6c9; border-radius: 5px; padding: 20px; margin: 20px 0; }
      .price-info { background: #e3f2fd; border: 1px solid #bbdefb; border-radius: 5px; padding: 20px; margin: 20px 0; }
      .button { display: inline-block; background: #4caf50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
      .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
      .progress-bar { background: #ddd; border-radius: 10px; height: 20px; margin: 10px 0; }
      .progress-fill { background: linear-gradient(90deg, #4caf50, #45a049); height: 100%; border-radius: 10px; width: ${progress}%; transition: width 0.3s ease; }
    </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📈 Price Update</h1>
      <p>Your target price is getting close!</p>
    </div>
    <div class="content">
      <div class="progress-box">
        <h2>📊 Progress Update</h2>
        <p><strong>Cryptocurrency:</strong> ${coinName}</p>
        <p><strong>Current Price:</strong> $${currentPrice.toLocaleString()}</p>
        <p><strong>Target Price:</strong> $${targetPrice.toLocaleString()}</p>
        <p><strong>Progress:</strong> ${progress}%</p>
        <div class="progress-bar">
          <div class="progress-fill"></div>
        </div>
      </div>
      <div class="price-info">
        <h3>🎯 What This Means</h3>
        <p>Your target price is getting close! Keep an eye on the market and be ready to take action.</p>
        <p>Current progress: ${progress}% towards your target.</p>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5176'}/dashboard" class="button">View Dashboard</a>
      </div>
      <div class="footer">
        <p>Best regards,<br /><strong>CryptoAlerts Team</strong></p>
        <p>This is an automated notification. Please do not reply to this email.</p>
      </div>
    </div>
  </div>
</body>
</html>
`;
};

// Routes
app.post('/api/email/alert-triggered', rateLimiterMiddleware, async (req, res) => {
  try {
    const { userEmail, alert } = req.body;
    
    if (!userEmail || !alert) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const transporter = createTransporter();
    const htmlContent = createAlertEmailHTML(alert);
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: userEmail,
      subject: `🚨 Alert Triggered: ${alert.coin_name} reached target price!`,
      html: htmlContent
    };
    
    await transporter.sendMail(mailOptions);
    
    res.json({ success: true, message: 'Alert email sent successfully' });
  } catch (error) {
    console.error('Error sending alert email:', error);
    res.status(500).json({ error: 'Failed to send email', details: error.message });
  }
});

app.post('/api/email/price-update', rateLimiterMiddleware, async (req, res) => {
  try {
    const { userEmail, coinName, currentPrice, targetPrice } = req.body;
    
    if (!userEmail || !coinName || !currentPrice || !targetPrice) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const transporter = createTransporter();
    const htmlContent = createPriceUpdateEmailHTML(coinName, currentPrice, targetPrice);
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: userEmail,
      subject: `📈 Price Update: ${coinName} getting close to target!`,
      html: htmlContent
    };
    
    await transporter.sendMail(mailOptions);
    
    res.json({ success: true, message: 'Price update email sent successfully' });
  } catch (error) {
    console.error('Error sending price update email:', error);
    res.status(500).json({ error: 'Failed to send email', details: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Email server running on port ${PORT}`);
  console.log(`📧 Email service: ${process.env.EMAIL_SERVICE || 'gmail'}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5176'}`);
});
