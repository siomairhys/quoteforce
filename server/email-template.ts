import { QuoteWithDetails } from "@shared/schema";

export function generateQuoteEmailHTML(quote: QuoteWithDetails): string {
  const clientName = quote.client?.name || '';
  const clientCompany = quote.client?.company || '';
  const clientEmail = quote.client?.email || '';
  const projectAddress = quote.client?.address || '';
  const projectTitle = quote.title || '';
  const issueDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const companyName = quote.companyName || 'Our Company';
  const validityPeriod = quote.validUntil 
    ? new Date(quote.validUntil).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '30 days from issue date';

  // Generate line items table rows
  const lineItemsHTML = (quote.lineItems || []).map(item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${item.description || ''}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity || 0}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">$${parseFloat(item.unitPrice?.toString() || '0').toFixed(2)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600;">$${parseFloat(item.total?.toString() || '0').toFixed(2)}</td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quotation Summary - ${projectTitle}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
  <div style="background-color: white; padding: 40px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
    
    <!-- Header -->
    <div style="border-bottom: 4px solid #8b5cf6; padding-bottom: 20px; margin-bottom: 30px;">
      <h1 style="margin: 0; color: #8b5cf6; font-size: 28px;">QUOTATION PROPOSAL</h1>
      <p style="margin: 5px 0 0 0; color: #6b7280; font-size: 14px;">Date of Issue: ${issueDate}</p>
    </div>

    <!-- Client Information -->
    <div style="margin-bottom: 30px;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="width: 50%; padding-right: 20px; vertical-align: top;">
            <h3 style="margin: 0 0 10px 0; color: #374151; font-size: 14px; text-transform: uppercase;">Client / Owner</h3>
            <p style="margin: 0; font-weight: 600;">${clientName}</p>
            ${clientCompany ? `<p style="margin: 5px 0;">${clientCompany}</p>` : ''}
          </td>
          <td style="width: 50%; padding-left: 20px; vertical-align: top;">
            <h3 style="margin: 0 0 10px 0; color: #374151; font-size: 14px; text-transform: uppercase;">Property Address</h3>
            <p style="margin: 0;">${projectAddress || 'N/A'}</p>
          </td>
        </tr>
      </table>
    </div>

    <!-- Project Details -->
    <div style="margin-bottom: 30px;">
      <h3 style="margin: 0 0 10px 0; color: #374151; font-size: 14px; text-transform: uppercase;">Attention</h3>
      <p style="margin: 0;">${clientName} / ${clientEmail}</p>
      <h3 style="margin: 20px 0 10px 0; color: #374151; font-size: 14px; text-transform: uppercase;">Project Title</h3>
      <p style="margin: 0; font-weight: 600; color: #8b5cf6;">${projectTitle}</p>
    </div>

    <!-- Executive Summary -->
    <div style="background-color: #f3f4f6; padding: 20px; border-radius: 6px; margin-bottom: 30px;">
      <h2 style="margin: 0 0 15px 0; color: #374151; font-size: 20px;">Executive Summary</h2>
      <p style="margin: 0;">We are pleased to submit this proposal for your consideration regarding the project: <strong>${projectTitle}</strong>.</p>
      <p style="margin: 10px 0 0 0;">Our objective is to provide a high-quality solution through our proven system and approach, ensuring long-term value and performance. Below is your Quotation Summary.</p>
    </div>

    <!-- Financial Summary -->
    <div style="margin-bottom: 30px;">
      <h2 style="margin: 0 0 20px 0; color: #374151; font-size: 20px;">Financial Summary</h2>
      <p style="margin: 0 0 15px 0; font-size: 18px; font-weight: 600;">Total Project Quote: <span style="color: #8b5cf6;">$${parseFloat(quote.total?.toString() || '0').toFixed(2)}</span></p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
        <thead>
          <tr style="background-color: #8b5cf6; color: white;">
            <th style="padding: 12px; text-align: left;">Description</th>
            <th style="padding: 12px; text-align: center;">Quantity</th>
            <th style="padding: 12px; text-align: right;">Unit Price</th>
            <th style="padding: 12px; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${lineItemsHTML}
          <tr style="background-color: #f9fafb;">
            <td colspan="3" style="padding: 12px; text-align: right; font-weight: 600;">Subtotal:</td>
            <td style="padding: 12px; text-align: right; font-weight: 600;">$${parseFloat(quote.subtotal?.toString() || '0').toFixed(2)}</td>
          </tr>
          ${parseFloat(quote.taxAmount?.toString() || '0') > 0 ? `
          <tr>
            <td colspan="3" style="padding: 12px; text-align: right;">Tax (${parseFloat(quote.taxRate?.toString() || '0').toFixed(2)}%):</td>
            <td style="padding: 12px; text-align: right;">$${parseFloat(quote.taxAmount?.toString() || '0').toFixed(2)}</td>
          </tr>
          ` : ''}
          ${parseFloat(quote.discountAmount?.toString() || '0') > 0 ? `
          <tr>
            <td colspan="3" style="padding: 12px; text-align: right;">Discount (${parseFloat(quote.discountPercent?.toString() || '0').toFixed(2)}%):</td>
            <td style="padding: 12px; text-align: right; color: #059669;">-$${parseFloat(quote.discountAmount?.toString() || '0').toFixed(2)}</td>
          </tr>
          ` : ''}
          ${parseFloat(quote.shippingCost?.toString() || '0') > 0 ? `
          <tr>
            <td colspan="3" style="padding: 12px; text-align: right;">Shipping:</td>
            <td style="padding: 12px; text-align: right;">$${parseFloat(quote.shippingCost?.toString() || '0').toFixed(2)}</td>
          </tr>
          ` : ''}
          <tr style="background-color: #8b5cf6; color: white; font-size: 18px;">
            <td colspan="3" style="padding: 12px; text-align: right; font-weight: 700;">Total Project Cost:</td>
            <td style="padding: 12px; text-align: right; font-weight: 700;">$${parseFloat(quote.total?.toString() || '0').toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Payment Schedule -->
    <div style="margin-bottom: 30px;">
      <h3 style="margin: 0 0 15px 0; color: #374151; font-size: 18px;">Payment Schedule</h3>
      <ul style="margin: 0; padding-left: 20px;">
        <li>Down Payment (50%): <strong>$${(parseFloat(quote.total?.toString() || '0') * 0.5).toFixed(2)}</strong> - Due upon acceptance</li>
        <li>Final Payment (50%): <strong>$${(parseFloat(quote.total?.toString() || '0') * 0.5).toFixed(2)}</strong> - Due upon substantial completion</li>
      </ul>
    </div>

    <!-- Quote Validity -->
    <div style="background-color: #fef3c7; padding: 20px; border-left: 4px solid #f59e0b; border-radius: 6px; margin-bottom: 30px;">
      <h3 style="margin: 0 0 10px 0; color: #92400e; font-size: 16px;">Quote Validity Notice</h3>
      <p style="margin: 0; color: #78350f;">Please note that this quotation remains valid for 30 calendar days from the date of issuance. After this period, pricing and availability may vary and will require a new quotation request.</p>
      <p style="margin: 10px 0 0 0; font-weight: 600; color: #78350f;">Validity Period: ${validityPeriod}</p>
    </div>

    <!-- Terms and Conditions -->
    <div style="margin-bottom: 30px;">
      <h2 style="margin: 0 0 20px 0; color: #374151; font-size: 20px;">Quotation Terms and Conditions</h2>
      ${quote.terms ? `
        <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
          <p style="margin: 0; white-space: pre-wrap;">${quote.terms}</p>
        </div>
      ` : `
        <p style="margin: 0 0 15px 0;"><strong>Validity Period:</strong> All quotations issued by ${companyName} are valid for 30 days from the date of issuance unless otherwise stated.</p>
        <p style="margin: 0 0 15px 0;"><strong>Scope of Quotation:</strong> The quotation covers only the products and services explicitly listed.</p>
        <p style="margin: 0 0 15px 0;"><strong>Payment Terms:</strong> Payment terms will be outlined in the final invoice.</p>
      `}
    </div>

    <!-- Footer -->
    <div style="border-top: 2px solid #e5e7eb; padding-top: 20px; margin-top: 40px;">
      <p style="margin: 0; color: #6b7280; font-size: 14px; text-align: center;">
        Quote Number: <strong>${quote.number}</strong>
      </p>
      <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 14px; text-align: center;">
        ${companyName} | ${quote.companyEmail || ''} | ${quote.companyPhone || ''}
      </p>
      <p style="margin: 10px 0 0 0; color: #9ca3af; font-size: 12px; text-align: center;">
        This is an automated email from QuoteForce. Please do not reply to this email.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

export function generateQuoteEmailSubject(quote: QuoteWithDetails): string {
  return `Quotation Summary - ${quote.number} - ${quote.title}`;
}

export function generateQuoteEmailText(quote: QuoteWithDetails): string {
  const clientName = quote.client?.name || '';
  const projectTitle = quote.title || '';
  const issueDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  
  return `
QUOTATION PROPOSAL
Date of Issue: ${issueDate}

CLIENT: ${clientName}
PROJECT: ${projectTitle}
QUOTE NUMBER: ${quote.number}

Dear ${clientName},

We are pleased to submit this proposal for your consideration regarding the project: ${projectTitle}.

Total Project Quote: $${parseFloat(quote.total?.toString() || '0').toFixed(2)}

This quotation remains valid for 30 calendar days from the date of issuance.

For full details, please view the HTML version of this email.

Best regards,
${quote.companyName || 'QuoteForce'}
  `.trim();
}
