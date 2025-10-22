import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${options.to}`);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

export function generateProposalEmailHTML(
  proposalNumber: string,
  projectTitle: string,
  companyName: string,
  proposalLink?: string
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
          border-radius: 8px 8px 0 0;
        }
        .content {
          background: #f9fafb;
          padding: 30px 20px;
          border-left: 1px solid #e5e7eb;
          border-right: 1px solid #e5e7eb;
        }
        .footer {
          background: #f3f4f6;
          padding: 20px;
          text-align: center;
          font-size: 12px;
          color: #6b7280;
          border-radius: 0 0 8px 8px;
          border: 1px solid #e5e7eb;
        }
        .button {
          display: inline-block;
          background: #3b82f6;
          color: white;
          padding: 12px 30px;
          text-decoration: none;
          border-radius: 6px;
          margin: 20px 0;
          font-weight: 600;
        }
        .proposal-details {
          background: white;
          padding: 15px;
          border-radius: 6px;
          margin: 20px 0;
        }
        .detail-row {
          padding: 8px 0;
          border-bottom: 1px solid #e5e7eb;
        }
        .detail-label {
          font-weight: 600;
          color: #4b5563;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1 style="margin: 0; font-size: 24px;">New Proposal from ${companyName}</h1>
      </div>
      
      <div class="content">
        <p>Hello,</p>
        
        <p>Thank you for your interest in working with us. We're pleased to present you with the following proposal:</p>
        
        <div class="proposal-details">
          <div class="detail-row">
            <span class="detail-label">Proposal Number:</span> ${proposalNumber}
          </div>
          <div class="detail-row">
            <span class="detail-label">Project:</span> ${projectTitle}
          </div>
        </div>
        
        <p>Please find the complete proposal attached to this email. We've carefully crafted this proposal to address your specific needs and requirements.</p>
        
        ${proposalLink ? `
        <div style="text-align: center;">
          <a href="${proposalLink}" class="button">View Proposal Online</a>
        </div>
        ` : ''}
        
        <p>If you have any questions or would like to discuss any aspect of this proposal, please don't hesitate to reach out. We're here to help!</p>
        
        <p>We look forward to the opportunity to work with you.</p>
        
        <p>Best regards,<br><strong>${companyName}</strong></p>
      </div>
      
      <div class="footer">
        <p>This is an automated message from ${companyName}.</p>
      </div>
    </body>
    </html>
  `;
}

export function generateProposalEmailText(
  proposalNumber: string,
  projectTitle: string,
  companyName: string
): string {
  return `
New Proposal from ${companyName}

Hello,

Thank you for your interest in working with us. We're pleased to present you with the following proposal:

Proposal Number: ${proposalNumber}
Project: ${projectTitle}

Please find the complete proposal attached to this email. We've carefully crafted this proposal to address your specific needs and requirements.

If you have any questions or would like to discuss any aspect of this proposal, please don't hesitate to reach out. We're here to help!

We look forward to the opportunity to work with you.

Best regards,
${companyName}
  `.trim();
}
