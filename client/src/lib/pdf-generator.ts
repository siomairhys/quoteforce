// PDF generation utility
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export async function generateQuotePDF(quote: any): Promise<Blob> {
  try {
    // Try backend API first for better quality
    try {
      const response = await fetch(`/api/quotes/${quote.id}/pdf`, {
        method: 'GET',
        credentials: 'include'
      });

      if (response.ok) {
        return await response.blob();
      }
    } catch (apiError) {
      console.log('Backend PDF generation unavailable, using client-side fallback');
    }

    // Fallback to client-side generation
    return await generateClientSidePDF(quote);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}

async function generateClientSidePDF(quote: any): Promise<Blob> {
  // Create a temporary container with the quote HTML
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.width = '210mm'; // A4 width
  container.style.background = 'white';
  container.style.padding = '20mm';
  
  const isProposal = quote.status === 'proposal';
  
  if (isProposal) {
    container.innerHTML = generateProposalHTMLForClient(quote);
  } else {
    container.innerHTML = generateQuoteHTMLForClient(quote);
  }
  
  document.body.appendChild(container);
  
  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    const imgX = (pdfWidth - imgWidth * ratio) / 2;
    const imgY = 0;
    
    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio);
    
    return pdf.output('blob');
  } finally {
    document.body.removeChild(container);
  }
}

function generateQuoteHTMLForClient(quote: any): string {
  const company = quote.client?.company || {};
  const lineItems = quote.lineItems || [];
  const total = typeof quote.total === 'string' ? parseFloat(quote.total) : (quote.total || 0);
  
  return `
    <div style="font-family: Arial, sans-serif; color: #333;">
      <div style="border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px;">
        <h1 style="color: #2563eb; font-size: 28px; margin: 0;">Quote #${quote.number || 'DRAFT'}</h1>
        <p style="color: #666; margin: 5px 0;">${new Date(quote.validUntil || Date.now()).toLocaleDateString()}</p>
      </div>
      
      <div style="margin-bottom: 30px;">
        <h2 style="color: #2563eb; font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px;">Client Information</h2>
        <div style="background: #f8fafc; padding: 15px; border-left: 4px solid #2563eb;">
          <p style="margin: 5px 0;"><strong>${quote.client?.name || ''}</strong></p>
          <p style="margin: 5px 0;">${quote.client?.email || ''}</p>
          ${quote.client?.phone ? `<p style="margin: 5px 0;">${quote.client.phone}</p>` : ''}
        </div>
      </div>
      
      <div style="margin-bottom: 30px;">
        <h2 style="color: #2563eb; font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px;">Line Items</h2>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <thead>
            <tr style="background: #2563eb; color: white;">
              <th style="padding: 12px; text-align: left;">Description</th>
              <th style="padding: 12px; text-align: right;">Quantity</th>
              <th style="padding: 12px; text-align: right;">Unit Price</th>
              <th style="padding: 12px; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${lineItems.map((item: any) => `
              <tr style="border-bottom: 1px solid #e5e7eb;">
                <td style="padding: 10px 12px;">${item.description || ''}</td>
                <td style="padding: 10px 12px; text-align: right;">${item.quantity || 1}</td>
                <td style="padding: 10px 12px; text-align: right;">$${parseFloat(item.unitPrice || 0).toFixed(2)}</td>
                <td style="padding: 10px 12px; text-align: right;">$${(parseFloat(item.quantity || 1) * parseFloat(item.unitPrice || 0)).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      
      <div style="text-align: right; margin-top: 30px;">
        <p style="font-size: 24px; color: #2563eb; margin: 0;"><strong>Total: $${total.toFixed(2)}</strong></p>
      </div>
      
      ${quote.notes ? `
        <div style="margin-top: 30px;">
          <h2 style="color: #2563eb; font-size: 18px; border-bottom: 1px solid #e5e7eb; padding-bottom: 5px;">Notes</h2>
          <p style="white-space: pre-wrap; color: #666;">${quote.notes}</p>
        </div>
      ` : ''}
    </div>
  `;
}

function generateProposalHTMLForClient(quote: any): string {
  return generateQuoteHTMLForClient(quote);
}

export async function generatePublicQuotePDF(token: string): Promise<Blob> {
  try {
    const response = await fetch(`/api/quotes/public/${token}/pdf`, {
      method: 'GET'
    });

    if (!response.ok) {
      throw new Error(`Failed to generate PDF: ${response.statusText}`);
    }

    return await response.blob();
  } catch (error) {
    console.error('Error generating public PDF:', error);
    throw error;
  }
}

export function downloadPDF(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getPublicShareUrl(token: string): string {
  return `${window.location.origin}/api/quotes/public/${token}`;
}

export function getPublicPDFUrl(token: string): string {
  return `${window.location.origin}/api/quotes/public/${token}/pdf`;
}
