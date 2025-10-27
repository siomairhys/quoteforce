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
  // Find the existing preview element in the DOM if it exists
  const existingPreview = document.querySelector('[data-testid="quote-preview"]');
  
  if (existingPreview) {
    // If preview is visible, capture it directly
    return await captureElementAsPDF(existingPreview as HTMLElement);
  }
  
  // Otherwise, create a temporary container
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-99999px';
  container.style.width = '210mm';
  container.style.background = 'white';
  
  const isProposal = quote.status === 'proposal';
  
  if (isProposal) {
    container.innerHTML = generateProposalHTMLForClient(quote);
  } else {
    container.innerHTML = generateQuoteHTMLForClient(quote);
  }
  
  document.body.appendChild(container);
  
  try {
    return await captureElementAsPDF(container);
  } finally {
    document.body.removeChild(container);
  }
}

async function captureElementAsPDF(element: HTMLElement): Promise<Blob> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: 1200,
    windowHeight: element.scrollHeight
  });
  
  const imgData = canvas.toDataURL('image/png');
  
  // Legal paper size in points (1 inch = 72 points)
  // 8.5 x 14 inches = 612 x 1008 points
  const pageWidth = 612;
  const pageHeight = 1008;
  const margin = 40; // 40 points margin on all sides
  const headerHeight = 40; // Only for pages 2+
  const footerHeight = 30;
  const contentWidth = pageWidth - (2 * margin);
  
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: [pageWidth, pageHeight]
  });
  
  // Calculate scaling to fit content width
  const scale = contentWidth / canvas.width;
  const scaledImgWidth = canvas.width * scale;
  const scaledImgHeight = canvas.height * scale;
  
  // First page has no header, subsequent pages have header
  const firstPageContentHeight = pageHeight - (2 * margin) - footerHeight;
  const subsequentPageContentHeight = pageHeight - (2 * margin) - headerHeight - footerHeight;
  
  // Calculate number of pages needed
  let remainingHeight = scaledImgHeight;
  let totalPages = 0;
  
  if (remainingHeight > 0) {
    totalPages = 1;
    remainingHeight -= firstPageContentHeight;
  }
  
  while (remainingHeight > 0) {
    totalPages++;
    remainingHeight -= subsequentPageContentHeight;
  }
  
  // Get company name from the element if available
  const companyNameElement = element.querySelector('[data-company-name]');
  const companyName = companyNameElement?.textContent || 'Company Name';
  
  // Split content across pages
  for (let page = 0; page < totalPages; page++) {
    if (page > 0) {
      pdf.addPage();
    }
    
    // Add header only to pages after the first (page 0 has logo in content)
    if (page > 0) {
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.text(companyName, margin, margin + 15);
      pdf.setLineWidth(0.5);
      pdf.line(margin, margin + 25, pageWidth - margin, margin + 25);
    }
    
    // Calculate which portion of the canvas to show on this page
    const currentPageContentHeight = page === 0 ? firstPageContentHeight : subsequentPageContentHeight;
    
    // Calculate source Y position
    let sourceY = 0;
    for (let i = 0; i < page; i++) {
      const pageHeight = i === 0 ? firstPageContentHeight : subsequentPageContentHeight;
      sourceY += pageHeight;
    }
    sourceY = sourceY / scale;
    
    const sourceHeight = Math.min(currentPageContentHeight / scale, (canvas.height - sourceY));
    
    if (sourceHeight > 0) {
      // Create a temporary canvas for this page's content
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceHeight;
      const pageCtx = pageCanvas.getContext('2d');
      
      if (pageCtx) {
        pageCtx.drawImage(
          canvas,
          0, sourceY,
          canvas.width, sourceHeight,
          0, 0,
          canvas.width, sourceHeight
        );
        
        const pageImgData = pageCanvas.toDataURL('image/png');
        const pageImgHeight = sourceHeight * scale;
        
        // Add image content - first page has no header, subsequent pages do
        const yPosition = page === 0 ? margin : margin + headerHeight;
        pdf.addImage(
          pageImgData,
          'PNG',
          margin,
          yPosition,
          scaledImgWidth,
          pageImgHeight
        );
      }
    }
    
    // Add footer with page number
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    const pageText = `Page ${page + 1} of ${totalPages}`;
    const pageTextWidth = pdf.getTextWidth(pageText);
    pdf.text(pageText, pageWidth - margin - pageTextWidth, pageHeight - margin + 5);
  }
  
  return pdf.output('blob');
}

function generateQuoteHTMLForClient(quote: any): string {
  const subtotal = parseFloat(quote.subtotal || "0");
  const taxAmount = parseFloat(quote.taxAmount || "0");
  const total = parseFloat(quote.total || "0");
  const discountPercent = parseFloat(quote.discountPercent || "0");
  const discountAmount = parseFloat(quote.discountAmount || "0");
  const shippingCost = parseFloat(quote.shippingCost || "0");
  const taxRate = parseFloat(quote.taxRate || "0");

  return `
    <div style="background: white; color: black; max-width: 800px; margin: 0 auto; padding: 48px; font-family: Arial, sans-serif;">
      <!-- Header Section -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 48px;">
        <!-- Company Info -->
        <div>
          <h1 style="font-size: 18px; font-weight: 500; margin-bottom: 4px;">
            ${quote.companyName || "Your Company Inc."}
          </h1>
          <div style="font-size: 14px; color: #6b7280;">
            ${quote.companyAddress || "1234 Business Street, City, ST 12345"}
          </div>
          ${quote.companyPhone ? `<div style="font-size: 14px; color: #6b7280; margin-top: 4px;">${quote.companyPhone}</div>` : ''}
          ${quote.companyEmail ? `<div style="font-size: 14px; color: #6b7280;">${quote.companyEmail}</div>` : ''}
        </div>
      </div>

      <!-- Quote Title and Info -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px;">
        <div>
          <h2 style="font-size: 36px; font-weight: bold; margin-bottom: 24px;">QUOTE</h2>
          
          <!-- Bill To -->
          <div style="margin-bottom: 24px;">
            <h3 style="font-size: 14px; font-weight: 500; margin-bottom: 8px;">Bill To</h3>
            <div style="font-size: 14px;">
              <div style="font-weight: 500;">${quote.client?.name || ''}</div>
              ${quote.client?.address ? `<div style="color: #6b7280; white-space: pre-line;">${quote.client.address}</div>` : ''}
            </div>
          </div>
        </div>

        <!-- Quote Details -->
        <div style="text-align: right; font-size: 14px; min-width: 192px;">
          <div style="margin-bottom: 4px;">
            <span style="font-weight: 500; margin-right: 16px;">Quote #</span>
            <span>${quote.number || "PREVIEW"}</span>
          </div>
          <div style="margin-bottom: 4px;">
            <span style="font-weight: 500; margin-right: 16px;">Quote date</span>
            <span>${new Date(quote.createdAt || Date.now()).toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
          </div>
          <div>
            <span style="font-weight: 500; margin-right: 16px;">Due date</span>
            <span>${quote.validUntil ? new Date(quote.validUntil).toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric' }) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
          </div>
        </div>
      </div>

      <!-- Project Title -->
      ${quote.title ? `
        <div style="margin-bottom: 32px;">
          <h3 style="font-size: 18px; font-weight: 500;">${quote.title}</h3>
        </div>
      ` : ''}

      <!-- Line Items Table -->
      <div style="margin-bottom: 32px;">
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid #d1d5db;">
              <th style="text-align: left; padding: 12px 0; font-size: 14px; font-weight: 500; width: 48px;">QTY</th>
              <th style="text-align: left; padding: 12px 0; font-size: 14px; font-weight: 500;">Description</th>
              <th style="text-align: right; padding: 12px 0; font-size: 14px; font-weight: 500; width: 96px;">Unit Price</th>
              <th style="text-align: right; padding: 12px 0; font-size: 14px; font-weight: 500; width: 96px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${(quote.lineItems || []).map((item: any) => `
              <tr style="border-bottom: 1px solid #f3f4f6;">
                <td style="padding: 12px 0; font-size: 14px;">${parseFloat(item.quantity || 1).toFixed(2)}</td>
                <td style="padding: 12px 0; font-size: 14px;">
                  <div>${item.description || ''}</div>
                  ${item.details ? `<div style="font-size: 12px; color: #6b7280; margin-top: 4px;">${item.details}</div>` : ''}
                </td>
                <td style="padding: 12px 0; font-size: 14px; text-align: right;">${parseFloat(item.unitPrice || 0).toFixed(2)}</td>
                <td style="padding: 12px 0; font-size: 14px; text-align: right; font-weight: 500;">${parseFloat(item.total || 0).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Totals Section -->
      <div style="display: flex; justify-content: flex-end; margin-bottom: 32px;">
        <div style="width: 320px;">
          <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 1px solid #e5e7eb;">
            <span style="font-size: 14px;">Subtotal</span>
            <span style="font-size: 14px; font-weight: 500;">$${subtotal.toFixed(2)}</span>
          </div>
          
          ${discountAmount > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 1px solid #e5e7eb;">
              <span style="font-size: 14px;">Discount ${discountPercent > 0 ? `(${discountPercent}%)` : ''}</span>
              <span style="font-size: 14px; font-weight: 500; color: #dc2626;">-$${discountAmount.toFixed(2)}</span>
            </div>
          ` : ''}
          
          ${taxAmount > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 1px solid #e5e7eb;">
              <span style="font-size: 14px;">Tax ${taxRate > 0 ? `(${taxRate}%)` : ''}</span>
              <span style="font-size: 14px; font-weight: 500;">$${taxAmount.toFixed(2)}</span>
            </div>
          ` : ''}
          
          ${shippingCost > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 12px 0; border-top: 1px solid #e5e7eb;">
              <span style="font-size: 14px;">Shipping</span>
              <span style="font-size: 14px; font-weight: 500;">$${shippingCost.toFixed(2)}</span>
            </div>
          ` : ''}
          
          <div style="display: flex; justify-content: space-between; padding: 16px 0; border-top: 2px solid #000;">
            <span style="font-size: 18px; font-weight: 600;">Total</span>
            <span style="font-size: 18px; font-weight: 600;">$${total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <!-- Terms and Notes -->
      ${quote.terms ? `
        <div style="margin-top: 48px; padding-top: 24px; border-top: 1px solid #e5e7eb;">
          <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 8px;">Payment Terms</h3>
          <div style="font-size: 13px; color: #374151; line-height: 1.6;">${quote.terms.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}
      
      ${quote.notes ? `
        <div style="margin-top: 24px;">
          <h3 style="font-size: 14px; font-weight: 600; margin-bottom: 8px;">Notes</h3>
          <div style="font-size: 13px; color: #374151; line-height: 1.6;">${quote.notes.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}
    </div>
  `;
}

function generateProposalHTMLForClient(quote: any): string {
  const total = parseFloat(quote.total || "0");

  return `
    <div style="background: white; color: black; max-width: 800px; margin: 0 auto; padding: 48px; font-family: Georgia, 'Times New Roman', serif;">
      <!-- Header Section -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; padding-bottom: 16px; border-bottom: 2px solid #1a1a1a;">
        <!-- Company Logo/Name -->
        <div>
          ${quote.companyName ? `
            <h1 style="font-size: 28px; font-weight: bold; font-family: 'Arial Black', sans-serif;">${quote.companyName}</h1>
            ${quote.companyTagline ? `<div style="font-size: 12px; font-style: italic; color: #4a5568; margin-top: 4px;">"${quote.companyTagline}"</div>` : ''}
          ` : ''}
        </div>
        
        <!-- Company Contact Info -->
        <div style="text-align: right; font-size: 14px;">
          <div>${quote.companyAddress || "1234 Business Street, City, ST 12345"}</div>
          <div>Phone: ${quote.companyPhone || "(123) 456-7890"}</div>
          ${quote.companyEmail ? `<div>Email: ${quote.companyEmail}</div>` : ''}
        </div>
      </div>

      <!-- Client & Project Details -->
      <div style="font-size: 14px; margin-bottom: 24px; border-bottom: 2px solid #1a1a1a; padding-bottom: 16px;">
        <div style="display: flex; margin-bottom: 4px;">
          <span style="font-weight: bold; width: 160px;">CLIENT / OWNER:</span>
          <span>${quote.client?.company || quote.client?.name || ''}</span>
        </div>
        ${quote.client?.address ? `
          <div style="display: flex; margin-bottom: 4px;">
            <span style="font-weight: bold; width: 160px;">PROPERTY:</span>
            <span>${quote.client.address}</span>
          </div>
        ` : ''}
        <div style="display: flex; margin-bottom: 4px;">
          <span style="font-weight: bold; width: 160px;">ATTENTION:</span>
          <span>${quote.client?.name || quote.client?.email || 'N/A'}</span>
        </div>
        ${quote.projectTitle ? `
          <div style="display: flex; margin-bottom: 4px;">
            <span style="font-weight: bold; width: 160px;">PROJECT TITLE:</span>
            <span>${quote.projectTitle}</span>
          </div>
        ` : ''}
        <div style="display: flex;">
          <span style="font-weight: bold; width: 160px;">DATE OF ISSUE:</span>
          <span>${new Date(quote.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
        </div>
      </div>

      <!-- Proposal Title -->
      ${quote.proposalTitle ? `
        <h2 style="font-size: 16px; font-weight: bold; margin-bottom: 16px;">${quote.proposalTitle}</h2>
      ` : ''}

      <!-- Executive Summary -->
      ${quote.executiveSummary ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">Executive Summary</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.executiveSummary.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Project Scope -->
      ${quote.scopeOverview ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">I. Project Scope and Location</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.scopeOverview.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Existing Conditions -->
      ${quote.existingConditions ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">II. Evaluation of Existing Conditions and Critical Failure</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.existingConditions.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Proposed Solution -->
      ${quote.proposedSolution ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">III. Proposed Solution and Approach</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.proposedSolution.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Line Items -->
      ${quote.lineItems && quote.lineItems.length > 0 ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">Scope of Work</h3>
          <div>
            ${quote.lineItems.map((item: any) => `
              <div style="font-size: 14px; margin-bottom: 8px;">
                <div style="font-weight: 500;">${item.description || ''}</div>
                ${item.details ? `<div style="margin-left: 16px; margin-top: 2px;">${item.details}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Value Proposition -->
      ${quote.valueProposition ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">IV. Partnership and Strategic Value Proposition</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.valueProposition.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Project Logistics -->
      ${quote.projectLogistics ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">V. Project Logistics and Requirements</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.projectLogistics.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Project Timeline -->
      ${quote.projectTimeline ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">VI. Project Timeline and Completion</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.projectTimeline.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Financial Summary -->
      <div style="margin-bottom: 24px;">
        <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">VII. Financial Summary and Payment Terms</h3>
        <div style="font-size: 14px;">
          <div style="margin-bottom: 12px;">
            <span style="font-weight: bold;">Total Project Quote: </span>
            <span style="font-weight: bold;">$${total.toFixed(2)}</span>
          </div>
          
          ${quote.terms ? `
            <div>
              <div style="font-weight: bold; margin-bottom: 4px;">Payment Schedule</div>
              <div style="margin-left: 16px;">${quote.terms.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Warranty Information -->
      ${quote.warrantyInfo ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">IX. Product and Workmanship Warranty</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.warrantyInfo.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Authorized Agents Signature Section -->
      <div style="margin-top: 48px; padding-top: 24px; border-top: 2px solid #000;">
        <h3 style="font-size: 16px; font-weight: bold; margin-bottom: 16px; text-align: center;">AUTHORIZED AGENTS</h3>
        <div style="font-size: 11px; color: #333; margin-bottom: 24px; line-height: 1.5;">
          The undersigned parties, as authorized agents of their respective companies, acknowledge that they have read,
          understood, and agree to the terms and conditions of this Agreement, including this Proposal with attached
          Terms and Conditions.
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 48px; font-size: 11px;">
          <!-- Provider Section -->
          <div>
            <div style="text-align: center; font-weight: bold; margin-bottom: 16px; text-decoration: underline;">PROVIDER / CONTRACTOR</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Company:</span> ${quote.companyName || 'Your Company Inc.'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Address:</span> ${quote.companyAddress || 'N/A'}</div>
            <div style="margin-top: 12px; margin-bottom: 4px;"><span style="font-weight: bold;">Primary Contact:</span> ${quote.providerContact || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Office Phone:</span> ${quote.companyPhone || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Cell Phone:</span> ${quote.providerCellPhone || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Email:</span> ${quote.companyEmail || '________________'}</div>
            
            <div style="margin-top: 32px;">
              <div style="font-weight: bold; margin-bottom: 4px;">SIGNATURE:</div>
              <div style="border-bottom: 1px solid #000; height: 24px;"></div>
            </div>
            <div style="margin-top: 16px;">
              <div style="font-weight: bold; margin-bottom: 4px;">Printed Name:</div>
              <div style="border-bottom: 1px solid #000; height: 24px;"></div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px;">
              <div>
                <div style="font-weight: bold; margin-bottom: 4px;">Title:</div>
                <div style="border-bottom: 1px solid #000; height: 24px;"></div>
              </div>
              <div>
                <div style="font-weight: bold; margin-bottom: 4px;">Date:</div>
                <div style="border-bottom: 1px solid #000; height: 24px;"></div>
              </div>
            </div>
          </div>

          <!-- Customer Section -->
          <div>
            <div style="text-align: center; font-weight: bold; margin-bottom: 16px; text-decoration: underline;">CUSTOMER / CLIENT / OWNER</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Company:</span> ${quote.client?.company || quote.client?.name || 'N/A'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Address:</span> ${quote.client?.address || 'N/A'}</div>
            <div style="margin-top: 12px; margin-bottom: 4px;"><span style="font-weight: bold;">Primary Contact:</span> ${quote.client?.name || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Office Phone:</span> ${quote.client?.phone || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Cell Phone:</span> ${quote.clientCellPhone || '________________'}</div>
            <div style="margin-bottom: 4px;"><span style="font-weight: bold;">Email:</span> ${quote.client?.email || '________________'}</div>
            
            <div style="margin-top: 32px;">
              <div style="font-weight: bold; margin-bottom: 4px;">SIGNATURE:</div>
              <div style="border-bottom: 1px solid #000; height: 24px;"></div>
            </div>
            <div style="margin-top: 16px;">
              <div style="font-weight: bold; margin-bottom: 4px;">Printed Name:</div>
              <div style="border-bottom: 1px solid #000; height: 24px;"></div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px;">
              <div>
                <div style="font-weight: bold; margin-bottom: 4px;">Title:</div>
                <div style="border-bottom: 1px solid #000; height: 24px;"></div>
              </div>
              <div>
                <div style="font-weight: bold; margin-bottom: 4px;">Date:</div>
                <div style="border-bottom: 1px solid #000; height: 24px;"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Service Agreement - appears after signatures -->
      ${quote.serviceAgreement ? `
        <div style="margin-top: 48px; padding-top: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 16px;">Roofing Service Agreement: Terms and Conditions</h3>
          <div style="font-size: 14px; line-height: 1.8;">${quote.serviceAgreement.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}

      <!-- Additional Notes -->
      ${quote.notes ? `
        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: bold; margin-bottom: 8px;">Additional Notes</h3>
          <div style="font-size: 14px;">${quote.notes.replace(/<[^>]*>/g, '').replace(/\n/g, '<br>')}</div>
        </div>
      ` : ''}
    </div>
  `;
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
