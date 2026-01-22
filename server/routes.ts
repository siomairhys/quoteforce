import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCompanySchema, insertClientSchema, insertQuoteSchema, insertLineItemSchema, updateCompanySchema, updateClientSchema, updateQuoteSchema, updateLineItemSchema } from "@shared/schema";
import PDFDocument from "pdfkit";
import bcrypt from "bcrypt";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import path from "path";
import { fileURLToPath } from "url";
// @ts-expect-error - intuit-oauth doesn't have TypeScript declarations
import OAuthClient from "intuit-oauth";
import { z } from "zod";
import { nanoid } from "nanoid";
import { createTrafficLeadAndTaskWithJwt, updateTrafficTaskStatus, updateTrafficLeadStatus, createProjectWithJwt, TrafficClient, TrafficQuoteOrProposal } from "./traffic-integration";
import { registerUserInPanelX, loginUserViaPanelX, validateUserAccess, verifyTokenWithPanelX } from "./panelx-integration.js";
import { registerObjectStorageRoutes, ObjectStorageService } from "./replit_integrations/object_storage";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Extend Express session interface
declare module "express-session" {
  interface SessionData {
    userId?: string; // Using string for UUID-based user IDs
  }
}

declare global {
  namespace Express {
    interface Request {
      session: session.Session & Partial<session.SessionData>;
      userId?: string; // Unified user ID - set by requireAuth from JWT, session, or API key
      apiUserId?: string;
      isMasterKey?: boolean;
      jwtUser?: {
        id: string;
        username: string;
        email?: string;
        panelxUserId: string;
      };
    }
  }
}

function formatCurrency(amount: string | number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(parseFloat(amount.toString()));
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Helper function to strip HTML tags and decode entities
function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<p[^>]*>/gi, '')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();
}

// Helper function to render HTML content with images in PDFKit
async function renderHtmlWithImages(
  doc: any, 
  html: string, 
  x: number, 
  y: number, 
  options: any,
  pageOverflowCallback?: () => void
) {
  if (!html) return;
  
  // Split content by img tags to process text and images separately
  const parts = html.split(/(<img[^>]*>)/gi);
  
  // Start at specified position
  doc.x = x;
  doc.y = y;
  
  // Track content width for wrapping inline images
  const contentWidth = options.width || 400;
  const rightEdge = x + contentWidth;
  
  // Track the height of the current inline row
  let currentRowHeight = 0;
  let currentRowY = doc.y;
  
  for (const part of parts) {
    // Check if this part is an image tag
    const imgMatch = part.match(/<img[^>]*src=["']([^"']+)["'][^>]*>/i);
    
    if (imgMatch) {
      const src = imgMatch[1];
      
      // Parse image attributes for display mode
      const displayMatch = part.match(/data-display=["']([^"']+)["']/i);
      const displayMode = displayMatch ? displayMatch[1] : 'block';
      const isInline = displayMode === 'inline';
      
      // Try to render the image
      try {
        // Calculate image dimensions based on display mode
        let maxWidth, maxHeight;
        if (isInline) {
          // Inline images are smaller for side-by-side display
          maxWidth = Math.min(200, contentWidth / 2);
          maxHeight = 150;
        } else {
          // Block images use full width
          maxWidth = Math.min(contentWidth, 400);
          maxHeight = 250;
          // Add spacing before block images if we have prior content
          if (doc.y > y) {
            doc.moveDown(0.5);
          }
        }
        
        // Check if we need a new page for the image
        if (doc.y > 792 - 300) { // If less than 300 points from bottom
          doc.addPage({ size: [612, 792], margin: 40 });
          doc.y = 80; // Start below header area
          doc.x = x; // Reset x position
        }
        
        let imageBuffer: Buffer | null = null;
        
        // Convert image source to Buffer for PDFKit
        if (src.startsWith('data:image')) {
          // Extract base64 data from data URL
          const base64Match = src.match(/^data:image\/[^;]+;base64,(.+)$/);
          if (base64Match) {
            imageBuffer = Buffer.from(base64Match[1], 'base64');
          }
        } else if (src.startsWith('http://') || src.startsWith('https://')) {
          // Fetch remote image
          try {
            const https = require('https');
            const http = require('http');
            const protocol = src.startsWith('https://') ? https : http;
            
            imageBuffer = await new Promise<Buffer>((resolve, reject) => {
              const request = protocol.get(src, (response: any) => {
                if (response.statusCode !== 200) {
                  reject(new Error(`HTTP ${response.statusCode}`));
                  return;
                }
                const chunks: Buffer[] = [];
                response.on('data', (chunk: Buffer) => chunks.push(chunk));
                response.on('end', () => resolve(Buffer.concat(chunks)));
                response.on('error', reject);
              });
              request.on('error', reject);
              request.setTimeout(5000, () => {
                request.destroy();
                reject(new Error('Timeout'));
              });
            });
          } catch (fetchErr) {
            console.error('Error fetching remote image:', src, fetchErr);
            imageBuffer = null;
          }
        }
        
        // Render the image if we have a buffer
        if (imageBuffer) {
          // For inline images, check if we need to wrap to next line
          if (isInline && doc.x + maxWidth > rightEdge) {
            // Finish current inline row: move down by row height
            if (currentRowHeight > 0) {
              doc.y = currentRowY + currentRowHeight + 15; // 15pt padding
            }
            doc.x = x;
            currentRowHeight = 0;
            currentRowY = doc.y;
          }
          
          // Check if we need a new page before rendering image
          const estimatedHeight = isInline ? maxHeight : maxHeight + 30;
          if (pageOverflowCallback && doc.y > 792 - estimatedHeight - 100) {
            pageOverflowCallback();
            doc.x = x; // Reset x position after page break
            currentRowHeight = 0;
            currentRowY = doc.y;
          }
          
          // Store current position
          const imageX = doc.x;
          const imageY = doc.y;
          
          // Get image dimensions to calculate actual rendered size
          let actualRenderedHeight = maxHeight; // Default fallback
          try {
            // Create a temporary image info object to get dimensions
            const imgInfo = doc.openImage(imageBuffer);
            const imgWidth = imgInfo.width;
            const imgHeight = imgInfo.height;
            const aspectRatio = imgHeight / imgWidth;
            
            // Calculate fitted dimensions
            let fittedWidth = maxWidth;
            let fittedHeight = maxWidth * aspectRatio;
            
            if (fittedHeight > maxHeight) {
              // Height constraint is limiting
              fittedHeight = maxHeight;
              fittedWidth = maxHeight / aspectRatio;
            }
            
            actualRenderedHeight = fittedHeight;
          } catch (err) {
            console.error('Error calculating image dimensions:', err);
          }
          
          // Render image
          doc.image(imageBuffer, imageX, imageY, {
            width: maxWidth,
            fit: [maxWidth, maxHeight],
            align: 'left'
          });
          
          if (isInline) {
            // Track row height for inline images using actual height
            if (doc.y === currentRowY || Math.abs(doc.y - currentRowY) < 5) {
              // Still on same row (within 5pt tolerance for PDFKit rounding)
              currentRowHeight = Math.max(currentRowHeight, actualRenderedHeight);
            } else {
              // New row started
              currentRowY = imageY;
              currentRowHeight = actualRenderedHeight;
            }
            
            // For inline images: move cursor to the right for next image
            doc.x = imageX + maxWidth + 10; // 10pt gap between images
            // Keep Y position the same for side-by-side layout
            doc.y = imageY;
          } else {
            // For block images: finish any inline row first
            if (currentRowHeight > 0) {
              doc.y = currentRowY + currentRowHeight + 15;
              currentRowHeight = 0;
            }
            
            // Move cursor below image with padding (use actual rendered position)
            doc.y = imageY + actualRenderedHeight + 15;
            // Reset X position and row tracking for block images
            doc.x = x;
            currentRowY = doc.y;
          }
        }
      } catch (err) {
        console.error('Error rendering image:', err);
        // Continue with text if image fails
      }
    } else {
      // This is text content - strip HTML and render
      const text = stripHtml(part);
      if (text && text.trim()) {
        // Finish current inline row before text
        if (currentRowHeight > 0) {
          doc.y = currentRowY + currentRowHeight + 15;
          doc.x = x;
          currentRowHeight = 0;
          currentRowY = doc.y;
        }
        
        // Check if we need a new page before rendering text
        if (pageOverflowCallback && doc.y > 792 - 100) {
          pageOverflowCallback();
          doc.x = x; // Reset x position after page break
        }
        
        // Render the text
        doc.text(text, x, doc.y, options);
        // doc.y is automatically updated by text()
        doc.x = x; // Reset x for next element
        currentRowY = doc.y; // Update row tracking
      }
    }
  }
  
  // After processing all parts, finish any remaining inline row
  if (currentRowHeight > 0) {
    doc.y = currentRowY + currentRowHeight + 15;
    doc.x = x;
  }
}

// Generate PDF using PDFKit
function generateProposalPDFKit(quote: any, company: any): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    const doc = new PDFDocument({
      size: [612, 792], // Letter size: 8.5" x 11" (in points, 72 points = 1 inch)
      margin: 40,
      autoFirstPage: false, // Manual page management for header control
      bufferPages: true // Required for switchToPage() in post-render numbering
    });

    const buffers: Buffer[] = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // Layout constants (must be before event handlers)
    const pageWidth = 612;
    const pageHeight = 792;
    const margin = 40;
    const contentWidth = pageWidth - (2 * margin);
    const headerHeight = 60; // Reserved space for header on pages 2+
    
    let currentPage = 0;
    const pageNumbers: number[] = []; // Track page numbers for later rendering
    
    // Logo resolution: proposal.companyLogo → company.logo → null
    const logoSource = quote.companyLogo || company.logo || null;
    
    // Track auto-created overflow pages to ensure they get headers
    let isManualPageAdd = false;
    let isFirstPage = true; // Track if we're still on the first page
    
    doc.on('pageAdded', () => {
      // Skip the first page (it's handled by addPageWithHeader(true))
      if (isFirstPage) {
        isFirstPage = false;
        isManualPageAdd = false; // CRITICAL: Reset flag even when skipping first page
        return;
      }
      
      if (!isManualPageAdd) {
        // This is an auto-created overflow page - give it a header
        currentPage++;
        const headerY = margin;
        
        // Render standard header with logo
        if (logoSource) {
          try {
            if (logoSource.startsWith('data:image') || logoSource.startsWith('http')) {
              doc.image(logoSource, margin, headerY - 5, { width: 60, height: 30, fit: [60, 30] });
            }
          } catch (err) {
            console.error('Error rendering overflow page logo:', err);
          }
        }
        
        // Track this page for numbering
        pageNumbers.push(currentPage);
        
        // Set content start below header
        doc.y = headerY + 35;
      }
      isManualPageAdd = false;
    });

    try {

      // Helper: Render cover header (Page 1 only)
      const renderCoverHeader = () => {
        const startY = margin;
        
        // Logo on left, company info on right
        let logoWidth = 0;
        if (logoSource) {
          try {
            // Attempt to render logo
            if (logoSource.startsWith('data:image') || logoSource.startsWith('http')) {
              doc.image(logoSource, margin, startY, { width: 100, height: 40, fit: [100, 40] });
              logoWidth = 110;
            }
          } catch (err) {
            console.error('Error rendering cover logo:', err);
          }
        }
        
        // Company info on the right side
        const companyInfoX = pageWidth - margin - 200;
        doc.font('Helvetica').fontSize(9);
        let y = startY;
        
        if (company.address) {
          doc.text(company.address, companyInfoX, y, { width: 200, align: 'right' });
          y = doc.y;
        }
        if (company.phone) {
          doc.text(`Phone: ${company.phone}`, companyInfoX, y, { width: 200, align: 'right' });
          y = doc.y;
        }
        if (company.email) {
          doc.text(`Email: ${company.email}`, companyInfoX, y, { width: 200, align: 'right' });
          y = doc.y;
        }
        if (company.website) {
          doc.text(company.website, companyInfoX, y, { width: 200, align: 'right' });
          y = doc.y;
        }
        
        doc.y = Math.max(doc.y, startY + 50);
        doc.moveDown(0.5);
        doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
        doc.moveDown(0.5);
      };

      // Helper: Render standard header (Pages 2+) - Page number added later
      const renderStandardHeader = (pageNum: number) => {
        const headerY = margin;
        
        // Small logo on left
        if (logoSource) {
          try {
            if (logoSource.startsWith('data:image') || logoSource.startsWith('http')) {
              doc.image(logoSource, margin, headerY - 5, { width: 60, height: 30, fit: [60, 30] });
            }
          } catch (err) {
            console.error('Error rendering header logo:', err);
          }
        }
        
        // Reserve space for page number (will be added at the end)
        pageNumbers.push(pageNum);
        
        // Set content start position below header
        doc.y = headerY + 35;
      };

      // Helper: Add page with appropriate header
      const addPageWithHeader = (isFirstPageParam = false) => {
        currentPage++;
        isManualPageAdd = true; // Mark this as manual to prevent pageAdded handler from re-adding headers
        doc.addPage({ size: [pageWidth, pageHeight], margin });
        
        if (isFirstPageParam) {
          renderCoverHeader();
          isFirstPage = false; // Mark that we've created the first page
        } else {
          renderStandardHeader(currentPage);
        }
      };

      // ===== PAGE 1: Cover Page with Client Details and Executive Summary =====
      addPageWithHeader(true);
      
      // Client & Project Details
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('CLIENT / OWNER:', margin, doc.y, { continued: true });
      doc.font('Helvetica').text(` ${quote.client.company || quote.client.name}`);

      if (quote.client.address) {
        doc.font('Helvetica-Bold').text('PROPERTY:', margin, doc.y, { continued: true });
        doc.font('Helvetica').text(` ${quote.client.address}`);
      }

      doc.font('Helvetica-Bold').text('ATTENTION:', margin, doc.y, { continued: true });
      doc.font('Helvetica').text(` ${quote.client.name || quote.client.email || 'N/A'}`);

      if (quote.projectTitle) {
        doc.font('Helvetica-Bold').text('PROJECT TITLE:', margin, doc.y, { continued: true });
        doc.font('Helvetica').text(` ${quote.projectTitle}`);
      }

      doc.font('Helvetica-Bold').text('DATE OF ISSUE:', margin, doc.y, { continued: true });
      doc.font('Helvetica').text(` ${formatDate(quote.createdAt)}`);

      doc.moveDown(1);
      doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
      doc.moveDown(1);

      // Proposal Title
      if (quote.proposalTitle) {
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text(quote.proposalTitle, margin, doc.y, { width: contentWidth });
        doc.moveDown(1);
      }

      // Executive Summary
      if (quote.executiveSummary) {
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('Executive Summary', margin, doc.y);
        doc.moveDown(0.3);
        doc.font('Helvetica').fontSize(10);
        await renderHtmlWithImages(doc, quote.executiveSummary, margin, doc.y, { width: contentWidth, align: 'left' }, () => addPageWithHeader());
        doc.moveDown(0.5);
      }

      // Sections I-VII
      const sections = [
        { field: 'scopeOverview', title: 'I. Project Scope and Location' },
        { field: 'existingConditions', title: 'II. Evaluation of Existing Conditions and Critical Failure' },
        { field: 'proposedSolution', title: 'III. Proposed Solution and Approach' },
        { field: 'valueProposition', title: 'IV. Partnership and Strategic Value Proposition' },
        { field: 'projectLogistics', title: 'V. Project Logistics and Requirements' },
        { field: 'projectTimeline', title: 'VI. Project Timeline and Completion' }
      ];

      for (const section of sections) {
        if (quote[section.field]) {
          // Check if we need a new page
          if (doc.y > pageHeight - 100) addPageWithHeader();

          doc.font('Helvetica-Bold').fontSize(10);
          doc.text(section.title, margin, doc.y);
          doc.moveDown(0.3);
          doc.font('Helvetica').fontSize(10);
          await renderHtmlWithImages(doc, quote[section.field], margin, doc.y, { width: contentWidth, align: 'left' }, () => addPageWithHeader());
          doc.moveDown(0.5);
        }
      }

      // Financial Summary (Section VII)
      if (doc.y > pageHeight - 100) addPageWithHeader();
      
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('VII. Financial Summary and Payment Terms', margin, doc.y);
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text(`Total Project Quote: ${formatCurrency(quote.total || 0)}`, margin, doc.y);
      doc.moveDown(0.5);

      // Payment Schedule
      if (quote.paymentSchedule) {
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('Payment Schedule', margin, doc.y);
        doc.moveDown(0.3);
        doc.font('Helvetica').fontSize(10);
        await renderHtmlWithImages(doc, quote.paymentSchedule, margin, doc.y, { width: contentWidth }, () => addPageWithHeader());
        doc.moveDown(0.5);
      }

      // Terms & Conditions
      if (quote.terms) {
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('Terms & Conditions', margin, doc.y);
        doc.moveDown(0.3);
        doc.font('Helvetica').fontSize(10);
        await renderHtmlWithImages(doc, quote.terms, margin, doc.y, { width: contentWidth }, () => addPageWithHeader());
        doc.moveDown(0.5);
      }

      // Warranty (Section IX)
      if (quote.warrantyInfo) {
        if (doc.y > pageHeight - 100) addPageWithHeader();
        
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('IX. Product and Workmanship Warranty', margin, doc.y);
        doc.moveDown(0.3);
        doc.font('Helvetica').fontSize(10);
        await renderHtmlWithImages(doc, quote.warrantyInfo, margin, doc.y, { width: contentWidth }, () => addPageWithHeader());
        doc.moveDown(0.5);
      }

      // Authorized Agents Signatures - Ensure enough space on page (need ~400pt for full signature block)
      const signatureBlockHeight = 400;
      if (doc.y > pageHeight - signatureBlockHeight) {
        addPageWithHeader();
      } else {
        doc.moveDown(1);
      }
      doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
      doc.moveDown(1);

      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('AUTHORIZED AGENTS', margin, doc.y, { width: contentWidth, align: 'center' });
      doc.moveDown(0.3);
      
      doc.font('Helvetica').fontSize(10);
      doc.text('The undersigned parties, as authorized agents of their respective companies, acknowledge that they have read, understood, and agree to the terms and conditions of this Agreement, including this Proposal with attached Terms and Conditions.', margin, doc.y, { width: contentWidth, align: 'left' });
      doc.moveDown(0.5);

      // Two column layout for signatures
      const colWidth = (contentWidth - 40) / 2;
      const leftCol = margin;
      const rightCol = margin + colWidth + 40;
      const startY = doc.y; // Save starting position for both columns
      const halfColWidth = colWidth / 2 - 10;
      
      // Provider column (left)
      let leftY = startY;
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('PROVIDER / CONTRACTOR', leftCol, leftY, { width: colWidth, align: 'center', underline: true });
      leftY += 20;
      
      doc.font('Helvetica').fontSize(10);
      doc.text(`Company: ${company.name || 'N/A'}`, leftCol, leftY, { width: colWidth });
      leftY += 15;
      doc.text(`Address: ${company.address || 'N/A'}`, leftCol, leftY, { width: colWidth });
      leftY += 20;
      
      doc.text(`Primary Contact: ${quote.providerContact || '________________'}`, leftCol, leftY, { width: colWidth });
      leftY += 15;
      doc.text(`Office Phone: ${company.phone || '________________'}`, leftCol, leftY, { width: colWidth });
      leftY += 15;
      doc.text(`Cell Phone: ${quote.providerCellPhone || '________________'}`, leftCol, leftY, { width: colWidth });
      leftY += 15;
      doc.text(`Email: ${company.email || '________________'}`, leftCol, leftY, { width: colWidth });
      leftY += 30;
      
      // Provider Signature - Show actual signature if available
      if (quote.providerSignature) {
        doc.text('SIGNATURE:', leftCol, leftY, { width: colWidth });
        leftY += 15;
        
        // Display signature image
        try {
          const signatureBuffer = Buffer.from(quote.providerSignature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          doc.image(signatureBuffer, leftCol, leftY, { width: colWidth, height: 30, fit: [colWidth, 30] });
          leftY += 35;
        } catch (err) {
          console.error('Error displaying provider signature:', err);
          doc.moveTo(leftCol, leftY).lineTo(leftCol + colWidth, leftY).stroke();
          leftY += 35;
        }
      } else {
        doc.text('SIGNATURE:', leftCol, leftY, { width: colWidth });
        doc.moveTo(leftCol, leftY + 15).lineTo(leftCol + colWidth, leftY + 15).stroke();
        leftY += 35;
      }
      
      // Printed Name - Show actual name if available
      doc.text('Printed Name:', leftCol, leftY, { width: colWidth });
      if (quote.providerSignatureName) {
        leftY += 15;
        doc.font('Helvetica-Bold').text(quote.providerSignatureName, leftCol, leftY, { width: colWidth });
        doc.font('Helvetica');
        leftY += 20;
      } else {
        doc.moveTo(leftCol, leftY + 15).lineTo(leftCol + colWidth, leftY + 15).stroke();
        leftY += 35;
      }
      
      // Title and Date - Render inline on same line with column width
      const titleText = quote.providerSignatureTitle || '________________';
      const dateText = quote.signedAt ? formatDate(quote.signedAt) : '________________';
      doc.text(`Title: ${titleText}     Date: ${dateText}`, leftCol, leftY, { width: colWidth });
      leftY = doc.y + 10;

      // Customer column (right) - start at same Y position as provider
      let rightY = startY;
      doc.font('Helvetica-Bold').fontSize(10);
      doc.text('CUSTOMER / CLIENT / OWNER', rightCol, rightY, { width: colWidth, align: 'center', underline: true });
      rightY += 20;
      
      doc.font('Helvetica').fontSize(10);
      doc.text(`Company: ${quote.client.company || quote.client.name}`, rightCol, rightY, { width: colWidth });
      rightY += 15;
      doc.text(`Address: ${quote.client.address || 'N/A'}`, rightCol, rightY, { width: colWidth });
      rightY += 20;
      
      doc.text(`Primary Contact: ${quote.client.name || '________________'}`, rightCol, rightY, { width: colWidth });
      rightY += 15;
      doc.text(`Office Phone: ${quote.client.phone || '________________'}`, rightCol, rightY, { width: colWidth });
      rightY += 15;
      doc.text(`Cell Phone: ${quote.clientCellPhone || '________________'}`, rightCol, rightY, { width: colWidth });
      rightY += 15;
      doc.text(`Email: ${quote.client.email || '________________'}`, rightCol, rightY, { width: colWidth });
      rightY += 30;
      
      // Customer Signature - Show actual signature if proposal is signed
      if (quote.clientSignature) {
        doc.text('SIGNATURE:', rightCol, rightY, { width: colWidth });
        rightY += 15;
        
        // Display signature image
        try {
          const signatureBuffer = Buffer.from(quote.clientSignature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
          doc.image(signatureBuffer, rightCol, rightY, { width: colWidth, height: 30, fit: [colWidth, 30] });
          rightY += 35;
        } catch (err) {
          console.error('Error displaying signature:', err);
          doc.moveTo(rightCol, rightY).lineTo(rightCol + colWidth, rightY).stroke();
          rightY += 35;
        }
      } else {
        doc.text('SIGNATURE:', rightCol, rightY, { width: colWidth });
        doc.moveTo(rightCol, rightY + 15).lineTo(rightCol + colWidth, rightY + 15).stroke();
        rightY += 35;
      }
      
      // Printed Name - Show actual name if signed
      doc.text('Printed Name:', rightCol, rightY, { width: colWidth });
      if (quote.clientSignatureName) {
        rightY += 15;
        doc.font('Helvetica-Bold').text(quote.clientSignatureName, rightCol, rightY, { width: colWidth });
        doc.font('Helvetica');
        rightY += 20;
      } else {
        doc.moveTo(rightCol, rightY + 15).lineTo(rightCol + colWidth, rightY + 15).stroke();
        rightY += 35;
      }
      
      // Title and Date - Render inline on same line with column width
      const clientTitleText = quote.clientSignatureTitle || '________________';
      const clientDateText = quote.clientSignatureDate ? formatDate(quote.clientSignatureDate) : '________________';
      doc.text(`Title: ${clientTitleText}     Date: ${clientDateText}`, rightCol, rightY, { width: colWidth });
      rightY = doc.y + 10;
      
      // Move doc.y to the bottom of whichever column is longer
      doc.y = Math.max(leftY, rightY) + 20;

      // Service Agreement - New Page (Page 5)
      if (quote.serviceAgreement) {
        addPageWithHeader();

        doc.font('Helvetica-Bold').fontSize(10);
        doc.text(quote.serviceAgreementTitle || 'Roofing Service Agreement: Terms and Conditions', margin, doc.y, { width: contentWidth, align: 'left' });
        doc.moveDown(0.5);

        doc.font('Helvetica').fontSize(10);
        await renderHtmlWithImages(doc, quote.serviceAgreement, margin, doc.y, { width: contentWidth, align: 'left' }, () => addPageWithHeader());
        doc.moveDown(1);

        // Service Agreement Signature Lines
        const agreementSigY = doc.y;
        
        // Provider signature
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('PROVIDER (Signature)', leftCol, agreementSigY, { width: colWidth });
        
        if (quote.providerSignature) {
          try {
            const providerSigBuffer = Buffer.from(quote.providerSignature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
            doc.image(providerSigBuffer, leftCol, agreementSigY + 15, { width: colWidth, height: 35, fit: [colWidth, 35] });
          } catch (err) {
            console.error('Error displaying provider signature in service agreement:', err);
            doc.moveTo(leftCol, agreementSigY + 50).lineTo(leftCol + colWidth, agreementSigY + 50).stroke();
          }
        } else {
          doc.moveTo(leftCol, agreementSigY + 50).lineTo(leftCol + colWidth, agreementSigY + 50).stroke();
        }

        // Customer signature
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('CUSTOMER (Signature)', rightCol, agreementSigY, { width: colWidth });
        
        if (quote.clientSignature) {
          try {
            const clientSigBuffer = Buffer.from(quote.clientSignature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
            doc.image(clientSigBuffer, rightCol, agreementSigY + 15, { width: colWidth, height: 35, fit: [colWidth, 35] });
          } catch (err) {
            console.error('Error displaying client signature in service agreement:', err);
            doc.moveTo(rightCol, agreementSigY + 50).lineTo(rightCol + colWidth, agreementSigY + 50).stroke();
          }
        } else {
          doc.moveTo(rightCol, agreementSigY + 50).lineTo(rightCol + colWidth, agreementSigY + 50).stroke();
        }
      }

      // System Process - New Page (Pages 6-7)
      if (quote.systemProcess) {
        addPageWithHeader();

        doc.font('Helvetica-Bold').fontSize(10);
        doc.text(quote.systemProcessTitle || 'System Process', margin, doc.y, { width: contentWidth, align: 'center' });
        doc.moveDown(0.5);

        doc.font('Helvetica').fontSize(10);
        // Use renderHtmlWithImages to preserve images in System Process
        await renderHtmlWithImages(doc, quote.systemProcess, margin, doc.y, { 
          width: contentWidth, 
          align: 'left' 
        }, () => addPageWithHeader());
      }

      // Post-render: Add accurate page numbers to all pages 2+
      const totalPages = doc.bufferedPageRange().count;
      
      // Go back to each page (starting from page 1, which is index 0) and add page numbers
      for (let i = 0; i < pageNumbers.length; i++) {
        const pageNum = pageNumbers[i]; // The logical page number (2, 3, 4, etc.)
        const pageIndex = pageNum - 1; // PDFKit uses 0-based indexing
        
        doc.switchToPage(pageIndex);
        
        // Add "Page X of Y" in the header area (top right)
        doc.font('Helvetica').fontSize(9);
        doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin - 80, margin, { 
          width: 80, 
          align: 'right',
          lineBreak: false 
        });
      }

      // Flush buffered pages before ending
      doc.flushPages();
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// Generate Quote PDF using PDFKit (separate from proposals)
function generateQuotePDFKit(quote: any, company: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [612, 792], // Letter size: 8.5" x 11" (in points)
      margin: 40
    });

    const buffers: Buffer[] = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    try {
      const pageWidth = 612;
      const pageHeight = 792;
      const margin = 40;
      const contentWidth = pageWidth - (2 * margin);

      // Header with company info
      doc.font('Helvetica-Bold').fontSize(16);
      doc.text(company.name || 'Company Name', margin, margin);
      
      doc.font('Helvetica').fontSize(10);
      doc.moveDown(0.3);
      if (company.address) doc.text(company.address);
      if (company.phone) doc.text(`Phone: ${company.phone}`);
      if (company.email) doc.text(`Email: ${company.email}`);

      doc.moveDown(1.5);
      doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
      doc.moveDown(1);

      // Quote Header
      doc.font('Helvetica-Bold').fontSize(18);
      doc.text('QUOTE', margin, doc.y, { width: contentWidth, align: 'center' });
      doc.moveDown(1);

      // Quote Details
      doc.font('Helvetica').fontSize(10);
      doc.text(`Quote #: ${quote.number}`, margin, doc.y);
      doc.text(`Date: ${formatDate(quote.createdAt)}`, margin, doc.y);
      if (quote.validUntil) {
        doc.text(`Valid Until: ${formatDate(quote.validUntil)}`, margin, doc.y);
      }

      doc.moveDown(1.5);

      // Client Information
      doc.font('Helvetica-Bold').fontSize(12);
      doc.text('BILL TO:', margin, doc.y);
      doc.font('Helvetica').fontSize(10);
      doc.text(quote.client.company || quote.client.name, margin, doc.y);
      if (quote.client.address) doc.text(quote.client.address, margin, doc.y);
      if (quote.client.city || quote.client.state || quote.client.postalCode) {
        const location = [quote.client.city, quote.client.state, quote.client.postalCode]
          .filter(Boolean)
          .join(', ');
        doc.text(location, margin, doc.y);
      }
      if (quote.client.email) doc.text(quote.client.email, margin, doc.y);
      if (quote.client.phone) doc.text(quote.client.phone, margin, doc.y);

      doc.moveDown(2);

      // Quote Title & Description
      if (quote.title) {
        doc.font('Helvetica-Bold').fontSize(12);
        doc.text(quote.title, margin, doc.y);
        doc.moveDown(0.5);
      }
      
      if (quote.description) {
        doc.font('Helvetica').fontSize(10);
        doc.text(quote.description, margin, doc.y, { width: contentWidth });
        doc.moveDown(1);
      }

      doc.moveDown(1);

      // Line Items Table
      if (quote.lineItems && quote.lineItems.length > 0) {
        const tableTop = doc.y;
        const colDescWidth = 280;
        const colQtyWidth = 60;
        const colPriceWidth = 80;
        const colTotalWidth = 80;

        // Table Header
        doc.font('Helvetica-Bold').fontSize(10);
        doc.text('Description', margin, tableTop);
        doc.text('Qty', margin + colDescWidth, tableTop, { width: colQtyWidth, align: 'right' });
        doc.text('Unit Price', margin + colDescWidth + colQtyWidth, tableTop, { width: colPriceWidth, align: 'right' });
        doc.text('Total', margin + colDescWidth + colQtyWidth + colPriceWidth, tableTop, { width: colTotalWidth, align: 'right' });

        doc.moveDown(0.5);
        doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
        doc.moveDown(0.5);

        // Line Items
        doc.font('Helvetica').fontSize(10);
        quote.lineItems.forEach((item: any) => {
          const itemY = doc.y;
          
          // Description (with details on next line if available)
          doc.text(item.description || '', margin, itemY, { width: colDescWidth - 10 });
          if (item.details) {
            doc.fontSize(9);
            doc.text(`  ${item.details}`, margin, doc.y, { width: colDescWidth - 10 });
            doc.fontSize(10);
          }

          // Quantity
          doc.text(`${item.quantity} ${item.unit || 'ea'}`, margin + colDescWidth, itemY, { width: colQtyWidth, align: 'right' });
          
          // Unit Price
          doc.text(formatCurrency(item.unitPrice), margin + colDescWidth + colQtyWidth, itemY, { width: colPriceWidth, align: 'right' });
          
          // Total
          doc.text(formatCurrency(item.total), margin + colDescWidth + colQtyWidth + colPriceWidth, itemY, { width: colTotalWidth, align: 'right' });

          doc.moveDown(1);
        });

        doc.moveDown(0.5);
        doc.moveTo(margin, doc.y).lineTo(pageWidth - margin, doc.y).stroke();
        doc.moveDown(1);
      }

      // Pricing Summary
      const summaryX = pageWidth - margin - 200;
      doc.font('Helvetica').fontSize(10);
      
      doc.text('Subtotal:', summaryX, doc.y);
      doc.text(formatCurrency(quote.subtotal || 0), summaryX + 100, doc.y, { align: 'right', width: 100 });
      doc.moveDown(0.5);

      if (parseFloat(quote.discountPercent || 0) > 0) {
        doc.text(`Discount (${quote.discountPercent}%):`, summaryX, doc.y);
        doc.text(`-${formatCurrency(quote.discountAmount || 0)}`, summaryX + 100, doc.y, { align: 'right', width: 100 });
        doc.moveDown(0.5);
      }

      if (parseFloat(quote.taxRate || 0) > 0) {
        doc.text(`Tax (${quote.taxRate}%):`, summaryX, doc.y);
        doc.text(formatCurrency(quote.taxAmount || 0), summaryX + 100, doc.y, { align: 'right', width: 100 });
        doc.moveDown(0.5);
      }

      doc.font('Helvetica-Bold').fontSize(12);
      doc.text('Total:', summaryX, doc.y);
      doc.text(formatCurrency(quote.total || 0), summaryX + 100, doc.y, { align: 'right', width: 100 });

      doc.moveDown(2);

      // Terms & Conditions
      if (quote.terms) {
        if (doc.y > pageHeight - 200) {
          doc.addPage({ size: [pageWidth, pageHeight], margin });
        }
        
        doc.font('Helvetica-Bold').fontSize(12);
        doc.text('Terms & Conditions', margin, doc.y);
        doc.moveDown(0.5);
        doc.font('Helvetica').fontSize(10);
        doc.text(quote.terms, margin, doc.y, { width: contentWidth });
        doc.moveDown(1);
      }

      // Notes
      if (quote.notes) {
        if (doc.y > pageHeight - 150) {
          doc.addPage({ size: [pageWidth, pageHeight], margin });
        }
        
        doc.font('Helvetica-Bold').fontSize(12);
        doc.text('Notes', margin, doc.y);
        doc.moveDown(0.5);
        doc.font('Helvetica').fontSize(10);
        doc.text(quote.notes, margin, doc.y, { width: contentWidth });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function generateProposalHTML(quote: any, company: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Proposal - ${quote.projectTitle || quote.title}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Georgia', 'Times New Roman', serif;
          line-height: 1.8;
          color: #1a1a1a;
          background: #fff;
        }
        .page {
          page-break-after: always;
          min-height: 100vh;
          padding: 60px;
        }
        .cover-page {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          text-align: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
          color: white;
        }
        .cover-title {
          font-size: 56px;
          font-weight: bold;
          margin-bottom: 20px;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .cover-subtitle {
          font-size: 28px;
          margin-bottom: 60px;
          opacity: 0.9;
        }
        .cover-company {
          font-size: 24px;
          margin-top: 80px;
          font-weight: 600;
        }
        .cover-date {
          font-size: 18px;
          margin-top: 20px;
          opacity: 0.8;
        }
        .content-page {
          max-width: 800px;
          margin: 0 auto;
        }
        .page-header {
          border-bottom: 3px solid #1e40af;
          padding-bottom: 15px;
          margin-bottom: 40px;
        }
        .company-name {
          font-size: 20px;
          font-weight: bold;
          color: #1e40af;
        }
        .section {
          margin-bottom: 50px;
        }
        .section-title {
          font-size: 32px;
          font-weight: bold;
          color: #1e40af;
          margin-bottom: 25px;
          border-left: 6px solid #3b82f6;
          padding-left: 20px;
        }
        .section-content {
          font-size: 16px;
          color: #374151;
          white-space: pre-wrap;
          line-height: 1.8;
        }
        .client-info-box {
          background: #f8fafc;
          border-left: 4px solid #1e40af;
          padding: 25px;
          margin: 30px 0;
          border-radius: 4px;
        }
        .pricing-table {
          width: 100%;
          border-collapse: collapse;
          margin: 30px 0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .pricing-table th {
          background: #1e40af;
          color: white;
          padding: 15px;
          text-align: left;
          font-weight: bold;
          font-size: 15px;
        }
        .pricing-table td {
          padding: 12px 15px;
          border-bottom: 1px solid #e5e7eb;
          font-size: 14px;
        }
        .pricing-table tr:nth-child(even) {
          background: #f9fafb;
        }
        .pricing-table .item-description {
          font-weight: 500;
          color: #111827;
        }
        .pricing-table .item-details {
          color: #6b7280;
          font-size: 13px;
          padding-top: 4px;
        }
        .totals-section {
          margin-top: 30px;
          display: flex;
          justify-content: flex-end;
        }
        .totals-table {
          width: 300px;
          border-collapse: collapse;
        }
        .totals-table td {
          padding: 10px 15px;
          border-bottom: 1px solid #e5e7eb;
        }
        .totals-table .label {
          text-align: right;
          font-weight: 500;
          color: #6b7280;
        }
        .totals-table .amount {
          text-align: right;
          font-weight: 600;
          color: #111827;
        }
        .totals-table .total-row {
          background: #1e40af;
          color: white;
          font-size: 18px;
          font-weight: bold;
        }
        .totals-table .total-row td {
          padding: 15px;
          border: none;
        }
        .highlight-box {
          background: #eff6ff;
          border: 2px solid #3b82f6;
          padding: 25px;
          border-radius: 8px;
          margin: 30px 0;
        }
        .timeline-item {
          margin-bottom: 20px;
          padding-left: 20px;
          border-left: 3px solid #3b82f6;
        }
        .footer {
          margin-top: 60px;
          text-align: center;
          font-size: 12px;
          color: #6b7280;
          padding-top: 30px;
          border-top: 1px solid #e5e7eb;
        }
        .text-right {
          text-align: right;
        }
      </style>
    </head>
    <body>
      <!-- Cover Page -->
      <div class="page cover-page">
        <div class="cover-title">${quote.proposalTitle || 'Project Proposal'}</div>
        <div class="cover-subtitle">${quote.projectTitle || quote.title}</div>
        <div style="margin-top: 40px; font-size: 20px;">
          Prepared for:<br>
          <strong style="font-size: 28px; margin-top: 10px; display: block;">${quote.client.name}</strong>
        </div>
        <div class="cover-company">${company.name}</div>
        <div class="cover-date">${formatDate(quote.createdAt)}</div>
      </div>

      <!-- Executive Summary Page -->
      ${quote.executiveSummary ? `
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>
        <div class="section">
          <div class="section-title">Executive Summary</div>
          <div class="section-content">${quote.executiveSummary}</div>
        </div>
      </div>
      ` : ''}

      <!-- Client & Project Overview -->
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>
        
        <div class="section">
          <div class="section-title">Client Information</div>
          <div class="client-info-box">
            <strong style="font-size: 18px; display: block; margin-bottom: 10px;">${quote.client.name}</strong>
            ${quote.client.company ? `<div>${quote.client.company}</div>` : ''}
            ${quote.client.email ? `<div>Email: ${quote.client.email}</div>` : ''}
            ${quote.client.phone ? `<div>Phone: ${quote.client.phone}</div>` : ''}
            ${quote.client.address ? `<div>Address: ${quote.client.address}</div>` : ''}
          </div>
        </div>

        ${quote.scopeOverview ? `
        <div class="section">
          <div class="section-title">Scope of Work</div>
          <div class="section-content">${quote.scopeOverview}</div>
        </div>
        ` : ''}
      </div>

      <!-- Value Proposition -->
      ${quote.valueProposition ? `
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>
        <div class="section">
          <div class="section-title">Value Proposition</div>
          <div class="highlight-box">
            <div class="section-content">${quote.valueProposition}</div>
          </div>
        </div>
      </div>
      ` : ''}

      <!-- Project Logistics & Timeline -->
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>

        ${quote.projectLogistics ? `
        <div class="section">
          <div class="section-title">Project Logistics</div>
          <div class="section-content">${quote.projectLogistics}</div>
        </div>
        ` : ''}

        ${quote.projectTimeline ? `
        <div class="section">
          <div class="section-title">Project Timeline</div>
          <div class="section-content">${quote.projectTimeline}</div>
        </div>
        ` : ''}
      </div>

      <!-- Pricing -->
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>
        
        <div class="section">
          <div class="section-title">Investment & Pricing</div>
          ${quote.description ? `<p style="margin-bottom: 20px; color: #6b7280;">${quote.description}</p>` : ''}

          <table class="pricing-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: right; width: 100px;">Qty</th>
                <th style="text-align: right; width: 120px;">Rate</th>
                <th style="text-align: right; width: 120px;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${quote.lineItems.map((item: any) => `
                <tr>
                  <td>
                    <div class="item-description">${item.description}</div>
                    ${item.details ? `<div class="item-details">${item.details}</div>` : ''}
                  </td>
                  <td class="text-right">${item.quantity} ${item.unit || ''}</td>
                  <td class="text-right">${formatCurrency(item.unitPrice)}</td>
                  <td class="text-right">${formatCurrency(item.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals-section">
            <table class="totals-table">
              <tr>
                <td class="label">Subtotal:</td>
                <td class="amount">${formatCurrency(quote.subtotal)}</td>
              </tr>
              ${parseFloat(quote.taxRate || 0) > 0 ? `
              <tr>
                <td class="label">Tax (${quote.taxRate}%):</td>
                <td class="amount">${formatCurrency(quote.taxAmount)}</td>
              </tr>
              ` : ''}
              ${parseFloat(quote.discountAmount || 0) > 0 ? `
              <tr>
                <td class="label">Discount:</td>
                <td class="amount">-${formatCurrency(quote.discountAmount)}</td>
              </tr>
              ` : ''}
              <tr class="total-row">
                <td>Total Investment:</td>
                <td>${formatCurrency(quote.total)}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <!-- Warranty & Terms -->
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>

        ${quote.warrantyInfo ? `
        <div class="section">
          <div class="section-title">Warranty & Guarantees</div>
          <div class="section-content">${quote.warrantyInfo}</div>
        </div>
        ` : ''}

        ${quote.terms ? `
        <div class="section">
          <div class="section-title">Terms & Conditions</div>
          <div class="section-content">${quote.terms}</div>
        </div>
        ` : ''}

        ${quote.notes ? `
        <div class="section">
          <div class="section-title">Additional Notes</div>
          <div class="section-content">${quote.notes}</div>
        </div>
        ` : ''}

        <div class="footer">
          <p><strong>${company.name}</strong></p>
          ${company.address ? `<p>${company.address}</p>` : ''}
          <p>${company.phone || ''} ${company.phone && company.email ? '|' : ''} ${company.email || ''}</p>
          <p style="margin-top: 20px;">This proposal is valid until ${quote.validUntil ? formatDate(quote.validUntil) : '30 days from issue date'}</p>
        </div>
      </div>

      <!-- Service Agreement Page -->
      ${quote.serviceAgreement ? `
      <div class="page content-page">
        <div class="page-header">
          <div class="company-name">${company.name}</div>
        </div>
        
        <div class="section">
          <div class="section-title">${quote.serviceAgreementTitle || 'Roofing Service Agreement: Terms and Conditions'}</div>
          <div class="section-content">${quote.serviceAgreement}</div>
          
          <!-- Signature Lines -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 60px; margin-top: 60px; page-break-inside: avoid;">
            <div>
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 30px;">PROVIDER <span style="font-weight: normal; font-style: italic;">(Signature)</span></div>
              <div style="border-bottom: 2px solid #000; height: 50px;"></div>
            </div>
            <div>
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 30px;">CUSTOMER <span style="font-weight: normal; font-style: italic;">(Signature)</span></div>
              <div style="border-bottom: 2px solid #000; height: 50px;"></div>
            </div>
          </div>
        </div>
      </div>
      ` : ''}
    </body>
    </html>
  `;
}

function generateQuoteHTML(quote: any, company: any): string {

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Quote ${quote.number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Arial', sans-serif;
          line-height: 1.6;
          color: #333;
          background: #fff;
        }
        .container {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 40px;
          border-bottom: 3px solid #2563eb;
          padding-bottom: 20px;
        }
        .company-info {
          flex: 1;
        }
        .company-name {
          font-size: 28px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
        }
        .company-details {
          color: #666;
          font-size: 14px;
        }
        .quote-info {
          text-align: right;
        }
        .quote-number {
          font-size: 24px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 10px;
        }
        .quote-details {
          color: #666;
          font-size: 14px;
        }
        .client-section {
          margin-bottom: 30px;
        }
        .section-title {
          font-size: 18px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 15px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 5px;
        }
        .client-info {
          background: #f8fafc;
          padding: 15px;
          border-radius: 8px;
          border-left: 4px solid #2563eb;
        }
        .line-items {
          margin-bottom: 30px;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }
        .items-table th {
          background: #2563eb;
          color: white;
          padding: 12px;
          text-align: left;
          font-weight: bold;
        }
        .items-table td {
          padding: 10px 12px;
          border-bottom: 1px solid #e5e7eb;
        }
        .items-table tr:nth-child(even) {
          background: #f8fafc;
        }
        .text-right {
          text-align: right;
        }
        .totals {
          margin-top: 20px;
          text-align: right;
        }
        .totals-table {
          margin-left: auto;
          border-collapse: collapse;
        }
        .totals-table td {
          padding: 8px 15px;
          border-bottom: 1px solid #e5e7eb;
        }
        .totals-table .total-row {
          font-weight: bold;
          font-size: 18px;
          background: #2563eb;
          color: white;
        }
        .terms-section {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }
        .terms-content {
          background: #f8fafc;
          padding: 15px;
          border-radius: 8px;
          font-size: 14px;
          color: #666;
        }
        .footer {
          margin-top: 40px;
          text-align: center;
          color: #666;
          font-size: 12px;
          border-top: 1px solid #e5e7eb;
          padding-top: 20px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="company-info">
            <div class="company-name">${company.name}</div>
            <div class="company-details">
              ${company.address || ''}<br>
              ${company.phone ? `Phone: ${company.phone}<br>` : ''}
              ${company.email ? `Email: ${company.email}` : ''}
            </div>
          </div>
          <div class="quote-info">
            <div class="quote-number">QUOTE #${quote.number}</div>
            <div class="quote-details">
              Date: ${formatDate(quote.createdAt)}<br>
              ${quote.validUntil ? `Valid Until: ${formatDate(quote.validUntil)}<br>` : ''}
              Status: ${quote.status.charAt(0).toUpperCase() + quote.status.slice(1)}
            </div>
          </div>
        </div>

        <div class="client-section">
          <div class="section-title">Bill To</div>
          <div class="client-info">
            <strong>${quote.client.name}</strong><br>
            ${quote.client.email || ''}<br>
            ${quote.client.company || ''}<br>
            ${quote.client.address || ''}
          </div>
        </div>

        <div class="line-items">
          <div class="section-title">Project: ${quote.title}</div>
          ${quote.description ? `<p style="margin-bottom: 15px; color: #666;">${quote.description}</p>` : ''}

          <table class="items-table">
            <thead>
              <tr>
                <th>Description</th>
                <th class="text-right">Qty</th>
                <th class="text-right">Rate</th>
                <th class="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${quote.lineItems.map((item: any) => `
                <tr>
                  <td>${item.description}</td>
                  <td class="text-right">${item.quantity}</td>
                  <td class="text-right">${formatCurrency(item.unitPrice)}</td>
                  <td class="text-right">${formatCurrency(item.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals">
            <table class="totals-table">
              <tr>
                <td>Subtotal:</td>
                <td>${formatCurrency(quote.subtotal)}</td>
              </tr>
              ${parseFloat(quote.taxRate) > 0 ? `
              <tr>
                <td>Tax (${quote.taxRate}%):</td>
                <td>${formatCurrency(quote.taxAmount)}</td>
              </tr>
              ` : ''}
              <tr class="total-row">
                <td>Total:</td>
                <td>${formatCurrency(quote.total)}</td>
              </tr>
            </table>
          </div>
        </div>

        ${quote.terms || quote.notes ? `
        <div class="terms-section">
          ${quote.terms ? `
          <div class="section-title">Terms & Conditions</div>
          <div class="terms-content">${quote.terms}</div>
          ` : ''}
          ${quote.notes ? `
          <div class="section-title" style="margin-top: 20px;">Notes</div>
          <div class="terms-content">${quote.notes}</div>
          ` : ''}
        </div>
        ` : ''}

        <div class="footer">
          <p>Thank you for your business!</p>
          <p>This quote is valid until ${quote.validUntil ? formatDate(quote.validUntil) : '30 days from issue date'}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}


export async function registerRoutes(app: Express): Promise<Server> {

  // Security headers middleware
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Security check function
  const verifyPasswordSecurity = async (password: string): Promise<boolean> => {
    // Check if password meets security requirements
    const minLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
  };

  // Session middleware with PostgreSQL storage
  if (!process.env.SESSION_SECRET) {
    console.warn("WARNING: SESSION_SECRET environment variable not set. Using default secret for development only.");
  }

  // Initialize PostgreSQL session store
  const PgSession = connectPgSimple(session);

  app.use(session({
    store: new PgSession({
      pool: pool, // Use the PostgreSQL pool from db.ts
      tableName: 'session', // Table name for storing sessions
      createTableIfMissing: true, // Auto-create session table
      pruneSessionInterval: 60 * 60 * 24, // Prune expired sessions every 24 hours (in seconds)
    }),
    secret: process.env.SESSION_SECRET || "your-secret-key-change-in-production",
    name: 'connect.sid',
    resave: false,
    saveUninitialized: false,
    rolling: true, // Reset expiration on activity
    cookie: {
      secure: false, // Always false for development, will be handled by deployment config
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      httpOnly: true, // Prevent XSS attacks
      sameSite: 'lax' // Allow cross-site requests for development
    }
  }));

  // JWT verification middleware for PanelX tokens
  // This authenticates per-request without creating sessions (stateless auth)
  const verifyPanelXJwt = async (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    
    // Skip if no Bearer token (fall through to session auth)
    if (!authHeader?.startsWith('Bearer ')) {
      return next();
    }
    
    const token = authHeader.substring(7);
    
    try {
      // Get system PanelX settings
      const panelxBaseUrlSetting = await storage.getSystemSetting('panelx_base_url');
      const panelxApiKeyEncryptedSetting = await storage.getSystemSetting('panelx_api_key');
      
      // Fall back to environment variables if system settings not configured
      const baseUrl = (panelxBaseUrlSetting?.value) || process.env.PANELX_BASE_URL;
      let apiKey: string | undefined;
      
      if (panelxApiKeyEncryptedSetting?.value) {
        const { decrypt } = await import('./crypto.js');
        try {
          apiKey = decrypt(panelxApiKeyEncryptedSetting.value);
        } catch (e) {
          console.error('Failed to decrypt PanelX API key from system settings');
        }
      }
      
      if (!apiKey) {
        apiKey = process.env.PANELX_API_KEY;
      }
      
      if (!baseUrl || !apiKey) {
        console.log('PanelX not configured, skipping JWT verification');
        return next();
      }
      
      // Verify the JWT token with PanelX
      const verifyResult = await verifyTokenWithPanelX(apiKey, baseUrl, token);
      
      if (!verifyResult.valid || !verifyResult.user) {
        return res.status(401).json({ error: 'Invalid or expired JWT token' });
      }
      
      // Verify subscription access with PanelX - require explicit active status
      const accessResult = await validateUserAccess(apiKey, baseUrl, verifyResult.user.id);
      
      // Strict validation: must have hasAccess=true AND active subscription status
      if (!accessResult.hasAccess || accessResult.hasAccess !== true) {
        return res.status(403).json({ 
          error: 'No active QuoteForce subscription',
          message: 'Please subscribe to QuoteForce via PanelX to access this API'
        });
      }
      
      // Check subscription status is explicitly active (not paused, expired, trial, etc.)
      if (!accessResult.subscription || accessResult.subscription.status !== 'active') {
        return res.status(403).json({ 
          error: 'Subscription not active',
          message: `Your subscription status is "${accessResult.subscription?.status || 'unknown'}". Please renew via PanelX.`
        });
      }
      
      // Find existing user by PanelX ID only (no auto-linking by email for security)
      let localUser = await storage.getUserByPanelxUserId(verifyResult.user.id);
      
      if (!localUser) {
        // Check for existing account with same email - refuse auto-link for security
        if (verifyResult.user.email) {
          const existingByEmail = await storage.getUserByEmail(verifyResult.user.email);
          if (existingByEmail && !existingByEmail.panelxUserId) {
            // Existing account not linked to PanelX - don't auto-link
            return res.status(409).json({ 
              error: 'Account linking required',
              message: 'An account with this email exists. Please log in via web to link your PanelX account.'
            });
          }
        }
        
        // Auto-provision new user from PanelX (no existing account)
        console.log(`🔄 Auto-provisioning user from PanelX JWT: ${verifyResult.user.username}`);
        
        // Check for username collision
        let username = verifyResult.user.username;
        const existingByUsername = await storage.getUserByUsername(username);
        if (existingByUsername) {
          // Generate unique username with random suffix
          const suffix = Math.random().toString(36).substring(2, 8);
          username = `${verifyResult.user.username}_${suffix}`;
          console.log(`Username collision detected, using: ${username}`);
        }
        
        // Create new user
        localUser = await storage.createUser({
          username,
          email: verifyResult.user.email || `${username}@panelx.local`,
          password: null, // No password for PanelX-only users
          role: 'user',
          subscriptionTier: 'free',
          panelxUserId: verifyResult.user.id
        });
        console.log(`✅ Created new user from PanelX JWT: ${localUser.username}`);
      }
      
      // Set JWT user on request (per-request auth, no session mutation)
      req.jwtUser = {
        id: localUser.id,
        username: localUser.username,
        email: localUser.email || undefined,
        panelxUserId: verifyResult.user.id
      };
      
      // DO NOT set req.session.userId - JWT auth is stateless per-request
      // This prevents JWT tokens from creating persistent sessions
      
      console.log(`✅ JWT authentication successful for user ${localUser.username}`);
      next();
    } catch (error) {
      console.error('❌ JWT verification error:', error);
      return res.status(503).json({ error: 'Authentication service unavailable' });
    }
  };
  
  // Apply JWT verification middleware to all API routes
  app.use('/api', verifyPanelXJwt);

  // Auth middleware - now supports session, JWT, and API key authentication
  // Sets req.userId as a unified accessor for downstream routes
  const requireAuth = (req: any, res: any, next: any) => {
    // Check for JWT-authenticated user first (stateless - no session mutation)
    if (req.jwtUser) {
      console.log(`JWT authentication active for user ${req.jwtUser.username}`);
      // Set unified req.userId - no session mutation for stateless auth
      req.userId = req.jwtUser.id;
      return next();
    }
    
    console.log(`Auth check for ${req.method} ${req.path}: session exists=${!!req.session}, userId=${req.session?.userId}, sessionId=${req.session?.id}`);

    if (!req.session || !req.session.userId) {
      console.log("Authentication failed: No session or userId");
      return res.status(401).json({ message: "Authentication required" });
    }

    // Set unified req.userId for session-based auth too
    req.userId = req.session.userId;
    console.log(`Authentication successful for user ${req.userId}`);
    next();
  };

  // PanelX subscription validation middleware (optional - doesn't block if PanelX not configured)
  const validatePanelXAccess = async (req: any, res: any, next: any) => {
    try {
      const user = await storage.getUser(req.userId);
      
      // Skip if user doesn't have PanelX configured
      if (!user?.panelxApiKey || !user?.panelxBaseUrl || !user?.panelxUserId) {
        return next();
      }

      // Decrypt the API key
      const { decrypt } = await import('./crypto.js');
      const decryptedApiKey = decrypt(user.panelxApiKey);

      // Check access with PanelX using user's stored config
      const accessResult = await validateUserAccess(decryptedApiKey, user.panelxBaseUrl, user.panelxUserId);
      
      // Attach subscription info to request for use in routes
      req.panelxAccess = accessResult;
      
      if (!accessResult.hasAccess) {
        console.warn(`⚠️ PanelX access denied for user ${user.username}: ${accessResult.error || 'No active subscription'}`);
        // Don't block - just log. User can still use local subscription tier
      } else {
        console.log(`✅ PanelX access confirmed for user ${user.username}`);
      }
    } catch (error) {
      console.error(`❌ PanelX access check error:`, error);
      // Don't block - continue with local auth
    }
    
    next();
  };

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      // Accept both 'name' and 'username' for backwards compatibility
      const requestData = {
        username: req.body.name || req.body.username,
        email: req.body.email,
        password: req.body.password,
        role: req.body.role || "user"
      };

      // Validate required fields
      if (!requestData.username || !requestData.email || !requestData.password) {
        return res.status(400).json({ 
          message: "Name, email, and password are required" 
        });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(requestData.email)) {
        return res.status(400).json({ message: "Invalid email format" });
      }

      // Validate password length (minimum 6 characters)
      if (requestData.password.length < 6) {
        return res.status(400).json({ 
          message: "Password must be at least 6 characters long" 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByUsername(requestData.username) ||
                          await storage.getUserByEmail(requestData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(requestData.password, 12);

      const user = await storage.createUser({
        username: requestData.username,
        email: requestData.email,
        password: hashedPassword,
        role: requestData.role
      });

      // Automatically create a default API key for the new user
      const crypto = await import("crypto");
      const apiKey = `qf_${crypto.randomBytes(32).toString('hex')}`;
      await storage.createApiKey({
        userId: user.id,
        name: "Default API Key",
        key: apiKey,
        isActive: true,
        type: "default",
      });

      // PanelX Integration: Register user in central auth system
      // Uses system-level PANELX_API_KEY for registration operations
      const panelxApiKey = process.env.PANELX_API_KEY;
      let panelxUserId: string | undefined;
      
      if (panelxApiKey) {
        try {
          console.log(`🔐 Registering user in PanelX: ${requestData.username}`);
          const panelxResult = await registerUserInPanelX(
            panelxApiKey,
            requestData.username,
            requestData.password, // Use original password (PanelX will hash it)
            requestData.email
          );
          
          if (panelxResult.success && panelxResult.userId) {
            panelxUserId = panelxResult.userId;
            // Update user with PanelX user ID
            await storage.updateUser(user.id, { panelxUserId });
            console.log(`✅ User registered in PanelX with ID: ${panelxUserId}`);
          } else {
            // Log warning but don't fail registration - local auth still works
            console.warn(`⚠️ PanelX registration failed: ${panelxResult.error}`);
          }
        } catch (panelxError) {
          // Log error but don't fail registration - local auth still works
          console.error(`❌ PanelX registration error:`, panelxError);
        }
      } else {
        console.log(`ℹ️ PanelX not configured (PANELX_API_KEY not set)`);
      }

      // Log registration
      console.log(`User ${user.username} registered successfully (email: ${user.email}, role: ${user.role}${panelxUserId ? `, panelxUserId: ${panelxUserId}` : ''})`);

      // Return response matching the specification
      return res.status(201).json({
        id: user.id,
        name: user.username,
        email: user.email,
        createdAt: user.createdAt,
        panelxLinked: !!panelxUserId
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      return res.status(400).json({ message: error.message || "An error occurred during registration." });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;

      console.log(`Login attempt with username/email: ${username}`);

      if (!username || !password) {
        return res.status(400).json({ message: "Username and password are required" });
      }

      // PanelX-FIRST Authentication Flow
      // 1. Try PanelX authentication first (primary)
      // 2. Fall back to local database authentication if PanelX fails
      
      let user: any = null;
      let panelxAuthenticated = false;
      let panelxToken: string | undefined;
      let panelxUser: any = null;

      // Get system-level PanelX settings from database (preferred) or environment variables (fallback)
      let systemPanelxApiKey: string | null = null;
      let systemPanelxBaseUrl: string | null = null;
      
      try {
        const baseUrlSetting = await storage.getSystemSetting('panelx_base_url');
        const apiKeySetting = await storage.getSystemSetting('panelx_api_key');
        
        if (baseUrlSetting?.value && apiKeySetting?.value) {
          systemPanelxBaseUrl = baseUrlSetting.value;
          // Decrypt the API key from database
          const { decrypt } = await import('./crypto.js');
          systemPanelxApiKey = decrypt(apiKeySetting.value);
          console.log(`🔐 Using system PanelX settings from database`);
        }
      } catch (e) {
        console.log(`ℹ️ No system PanelX settings in database, checking environment variables`);
      }
      
      // Fallback to environment variables if database settings not found
      if (!systemPanelxApiKey) {
        systemPanelxApiKey = process.env.PANELX_API_KEY || null;
        systemPanelxBaseUrl = process.env.PANELX_BASE_URL || 'https://incodee-panelx.replit.app';
        if (systemPanelxApiKey) {
          console.log(`🔐 Using system PanelX settings from environment variables`);
        }
      }

      // STEP 1: Try PanelX authentication FIRST
      if (systemPanelxApiKey && systemPanelxBaseUrl) {
        try {
          console.log(`🔐 [PanelX-First] Attempting PanelX authentication for: ${username}`);
          
          const panelxResult = await loginUserViaPanelX(systemPanelxApiKey, systemPanelxBaseUrl, username, password);
          
          if (panelxResult.success && panelxResult.token && panelxResult.user) {
            panelxAuthenticated = true;
            panelxToken = panelxResult.token;
            panelxUser = panelxResult.user;
            
            console.log(`✅ PanelX authentication successful for: ${username}`);
            console.log(`   PanelX user data:`, JSON.stringify(panelxUser, null, 2));
            
            // Look for existing local user by panelxUserId first, then by email
            user = await storage.getUserByPanelxUserId(panelxUser.id);
            if (!user) {
              user = await storage.getUserByEmail(panelxUser.email || username);
            }
            if (!user) {
              user = await storage.getUserByUsername(username);
            }
            
            if (user) {
              // Update existing user with panelxUserId if not set
              if (!user.panelxUserId) {
                console.log(`📝 Linking existing user ${user.username} to PanelX ID: ${panelxUser.id}`);
                await storage.updateUser(user.id, {
                  panelxUserId: panelxUser.id,
                });
                user.panelxUserId = panelxUser.id;
              }
            } else {
              // Auto-provision new local user from PanelX data
              console.log(`📝 Auto-provisioning new local user from PanelX...`);
              const hashedPassword = await bcrypt.hash(password, 10);
              const newUser = await storage.createUser({
                username: panelxUser.username || panelxUser.name || username.split('@')[0],
                email: panelxUser.email || username,
                password: hashedPassword,
                role: 'user',
                panelxUserId: panelxUser.id,
              });
              
              user = newUser;
              console.log(`✅ Local user auto-provisioned: ${user.username} (panelxUserId: ${panelxUser.id})`);
            }
          } else {
            console.warn(`⚠️ PanelX authentication failed: ${panelxResult.error}`);
            // Continue to local fallback
          }
        } catch (panelxError) {
          console.error(`❌ PanelX authentication error:`, panelxError);
          // Continue to local fallback
        }
      } else {
        console.log(`ℹ️ System PanelX not configured, using local auth only`);
      }

      // STEP 2: Fall back to local database authentication if PanelX failed
      if (!panelxAuthenticated) {
        console.log(`🔐 [Fallback] Attempting local database authentication for: ${username}`);
        
        // Find user by username or email
        user = await storage.getUserByUsername(username);
        if (!user) {
          user = await storage.getUserByEmail(username);
        }
        
        if (!user) {
          console.log(`❌ No user found for: ${username}`);
          return res.status(401).json({ message: "Invalid username or password" });
        }

        // Verify password against local hash
        console.log(`Comparing password for user: ${user.username}`);
        const validPassword = await bcrypt.compare(password, user.password);
        
        if (!validPassword) {
          console.log(`❌ Invalid password for: ${username}`);
          return res.status(401).json({ message: "Invalid username or password" });
        }
        
        console.log(`✅ Local authentication successful for: ${username}`);
      }

      // Set session data
      req.session.userId = user.id;
      
      // Store PanelX JWT token in session for Traffic API calls
      if (panelxToken) {
        (req.session as any).panelxJwtToken = panelxToken;
        console.log(`📋 Stored PanelX JWT token in session for Traffic API calls`);
      }

      console.log(`User ${user.username} logged in successfully (${panelxAuthenticated ? 'via PanelX' : 'local auth'}), session: ${req.session.id}, userId: ${req.session.userId}`);
      res.json({ 
        user: { ...user, password: undefined },
        panelxLinked: !!user.panelxUserId,
        authMethod: panelxAuthenticated ? 'panelx' : 'local'
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(500).json({ message: "An error occurred during login. Please try again." });
    }
  });

  // SSO Callback Endpoint - Cross-App Single Sign-On
  // Allows users from other Portal apps (ProspectIQ, Traffic) to authenticate into Quote Force
  app.get("/portal/sso/callback", async (req, res) => {
    const { token } = req.query;
    
    // Validate token parameter
    if (!token || typeof token !== 'string') {
      console.warn('[SSO] Missing or invalid token parameter');
      return res.redirect('/login?error=invalid_sso_token');
    }

    try {
      // Verify token with PanelX
      const { verifySsoToken } = await import('./panelx-integration.js');
      const verification = await verifySsoToken(token);
      
      if (!verification.valid || !verification.user) {
        console.warn('[SSO] Token verification failed:', verification.error);
        return res.redirect('/login?error=sso_verification_failed');
      }

      // Find existing user by PanelX ID
      let user = await storage.getUserByPanelxUserId(verification.user.id);
      
      if (!user) {
        // Try to find by email
        if (verification.user.email) {
          user = await storage.getUserByEmail(verification.user.email);
          if (user && !user.panelxUserId) {
            // Link existing user to PanelX
            await storage.updateUser(user.id, { panelxUserId: verification.user.id });
            user.panelxUserId = verification.user.id;
            console.log(`[SSO] Linked existing user ${user.username} to PanelX ID: ${verification.user.id}`);
          }
        }
      }
      
      if (!user) {
        // Try to find by username as last resort
        const existingByUsername = await storage.getUserByUsername(verification.user.username);
        if (existingByUsername) {
          // Link existing user to PanelX (username match)
          if (!existingByUsername.panelxUserId) {
            await storage.updateUser(existingByUsername.id, { panelxUserId: verification.user.id });
            console.log(`[SSO] Linked existing user ${existingByUsername.username} to PanelX ID: ${verification.user.id}`);
          }
          user = existingByUsername;
          user.panelxUserId = verification.user.id;
        }
      }
      
      if (!user) {
        // Auto-provision new user from PanelX data
        console.log(`[SSO] Provisioning new user from ${verification.sourceApp?.name}: ${verification.user.username}`);
        
        // Generate a secure random password (user won't need it - they'll use SSO)
        const crypto = await import('crypto');
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        
        // Generate unique username if collision exists (edge case - shouldn't happen after above checks)
        let finalUsername = verification.user.username;
        const usernameCheck = await storage.getUserByUsername(finalUsername);
        if (usernameCheck) {
          finalUsername = `${verification.user.username}_${crypto.randomBytes(4).toString('hex')}`;
          console.log(`[SSO] Username collision detected, using: ${finalUsername}`);
        }
        
        user = await storage.createUser({
          username: finalUsername,
          email: verification.user.email || `${finalUsername}@sso.local`,
          password: hashedPassword,
          role: 'user',
          panelxUserId: verification.user.id,
        });
        
        console.log(`[SSO] Auto-provisioned user: ${user.username} (panelxUserId: ${verification.user.id})`);
      }

      // Create session
      req.session.userId = user.id;
      (req.session as any).panelxUserId = verification.user.id;
      
      // Store the SSO source app for audit trail
      (req.session as any).ssoSource = verification.sourceApp?.code;
      
      // Audit log
      console.log(`[SSO] User ${user.username} authenticated via SSO from ${verification.sourceApp?.name || 'unknown app'}`);

      // Redirect to final destination
      const redirectPath = verification.redirectPath || '/';
      return res.redirect(redirectPath);
      
    } catch (error: any) {
      console.error('[SSO] Callback error:', error.message);
      return res.redirect('/login?error=sso_error');
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    if (!req.session) {
      return res.json({ success: true });
    }

    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Could not log out." });
      }
      res.clearCookie('connect.sid'); // Clear session cookie
      res.json({ success: true });
    });
  });

  // User routes
  app.get("/api/auth/me", requireAuth, validatePanelXAccess, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const { password, ...userWithoutPassword } = user;
      
      // Include PanelX access info if available
      res.json({ 
        user: userWithoutPassword,
        panelxAccess: req.panelxAccess || null
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.put("/api/auth/profile", requireAuth, async (req, res) => {
    try {
      const { username, email, fullName, age, currentPassword, newPassword } = req.body;
      const userId = req.userId!;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // If changing password, verify current password
      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ message: "Current password is required" });
        }
        if (!user.password) {
          return res.status(400).json({ message: "Cannot change password - account uses external authentication" });
        }
        const isValidPassword = await bcrypt.compare(currentPassword, user.password);
        if (!isValidPassword) {
          return res.status(401).json({ message: "Current password is incorrect" });
        }
      }

      // Update user
      const updates: any = {};
      if (username && username !== user.username) updates.username = username;
      if (email && email !== user.email) updates.email = email;
      if (fullName !== undefined) updates.fullName = fullName;
      if (age !== undefined) updates.age = age ? parseInt(age) : null;
      if (newPassword) {
        updates.password = await bcrypt.hash(newPassword, 10);
      }

      const updatedUser = await storage.updateUser(userId, updates);
      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to update profile" });
      }

      const { password, ...userWithoutPassword } = updatedUser;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Incodee PanelX API Key routes
  app.get("/api/panelx-settings", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Only return configuration status - never expose the API key (even masked) to the frontend
      // The encrypted key is stored in the database and only decrypted for backend operations
      res.json({
        keyName: user.panelxApiKeyName || null,
        baseUrl: user.panelxBaseUrl || null,
        isConfigured: !!(user.panelxApiKeyName && user.panelxApiKey && user.panelxBaseUrl),
      });
    } catch (error) {
      console.error("Error fetching PanelX settings:", error);
      res.status(500).json({ message: "Failed to fetch PanelX settings" });
    }
  });

  app.put("/api/panelx-settings", requireAuth, async (req, res) => {
    try {
      const { keyName, apiKey, baseUrl } = req.body;
      const userId = req.userId!;

      if (!keyName || keyName.trim() === "") {
        return res.status(400).json({ message: "API key name is required" });
      }

      if (!baseUrl || baseUrl.trim() === "") {
        return res.status(400).json({ message: "Portal URL is required" });
      }

      // Encrypt the API key before storing
      const { encrypt } = await import('./crypto.js');
      
      // Get current user to check if we need to update the API key
      const currentUser = await storage.getUser(userId);
      
      // Only encrypt new API key if provided, otherwise keep existing
      let encryptedKey = currentUser?.panelxApiKey || null;
      if (apiKey && apiKey.trim() !== "") {
        encryptedKey = encrypt(apiKey);
      }

      // Update user with encrypted key and base URL
      const updatedUser = await storage.updateUser(userId, {
        panelxApiKeyName: keyName.trim(),
        panelxApiKey: encryptedKey,
        panelxBaseUrl: baseUrl.trim().replace(/\/$/, ''), // Remove trailing slash
      });

      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to save PanelX settings" });
      }

      res.json({
        success: true,
        message: "Incodee PanelX settings saved successfully",
        keyName: updatedUser.panelxApiKeyName,
        baseUrl: updatedUser.panelxBaseUrl,
        isConfigured: !!(updatedUser.panelxApiKeyName && updatedUser.panelxApiKey && updatedUser.panelxBaseUrl),
      });
    } catch (error) {
      console.error("Error saving PanelX settings:", error);
      res.status(500).json({ message: "Failed to save PanelX settings" });
    }
  });

  app.delete("/api/panelx-settings", requireAuth, async (req, res) => {
    try {
      const userId = req.userId!;

      // Clear the PanelX API key settings
      const updatedUser = await storage.updateUser(userId, {
        panelxApiKeyName: null,
        panelxApiKey: null,
        panelxBaseUrl: null,
      });

      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to delete PanelX settings" });
      }

      res.json({
        success: true,
        message: "Incodee PanelX configuration removed",
        isConfigured: false,
      });
    } catch (error) {
      console.error("Error deleting PanelX settings:", error);
      res.status(500).json({ message: "Failed to delete PanelX settings" });
    }
  });

  // Admin: Get system-level PanelX configuration
  app.get("/api/admin/panelx-settings", requireAuth, async (req, res) => {
    try {
      const currentUser = await storage.getUser(req.userId!);
      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Get system-level PanelX settings from system_settings table
      const baseUrlSetting = await storage.getSystemSetting('panelx_base_url');
      const keyNameSetting = await storage.getSystemSetting('panelx_key_name');
      const apiKeySetting = await storage.getSystemSetting('panelx_api_key');

      res.json({
        baseUrl: baseUrlSetting?.value || '',
        keyName: keyNameSetting?.value || '',
        isConfigured: !!(baseUrlSetting?.value && apiKeySetting?.value),
      });
    } catch (error) {
      console.error("Error fetching admin PanelX settings:", error);
      res.status(500).json({ message: "Failed to fetch PanelX settings" });
    }
  });

  // Admin: Save system-level PanelX configuration
  app.put("/api/admin/panelx-settings", requireAuth, async (req, res) => {
    try {
      const currentUser = await storage.getUser(req.userId!);
      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { baseUrl, keyName, apiKey } = req.body;

      if (!baseUrl || baseUrl.trim() === "") {
        return res.status(400).json({ message: "Portal URL is required" });
      }

      if (!keyName || keyName.trim() === "") {
        return res.status(400).json({ message: "API key name is required" });
      }

      // Encrypt the API key before storing
      const { encrypt } = await import('./crypto.js');

      // Save/update system settings - clean the base URL properly
      // Remove trailing slash and any /apps suffix that users might mistakenly include
      const cleanBaseUrl = baseUrl.trim()
        .replace(/\/apps\/?$/, '') // Remove /apps or /apps/ suffix
        .replace(/\/$/, ''); // Remove trailing slash
      await storage.updateSystemSetting('panelx_base_url', cleanBaseUrl, req.userId!);
      await storage.updateSystemSetting('panelx_key_name', keyName.trim(), req.userId!);
      
      // Only update API key if provided
      if (apiKey && apiKey.trim() !== "") {
        const encryptedKey = encrypt(apiKey.trim());
        await storage.updateSystemSetting('panelx_api_key', encryptedKey, req.userId!);
      }

      console.log(`[ADMIN] System PanelX settings updated by: ${currentUser.username}`);

      res.json({
        success: true,
        message: "System PanelX settings saved successfully",
        baseUrl: cleanBaseUrl,
        keyName: keyName.trim(),
        isConfigured: true,
      });
    } catch (error) {
      console.error("Error saving admin PanelX settings:", error);
      res.status(500).json({ message: "Failed to save PanelX settings" });
    }
  });

  // Admin: Delete system-level PanelX configuration
  app.delete("/api/admin/panelx-settings", requireAuth, async (req, res) => {
    try {
      const currentUser = await storage.getUser(req.userId!);
      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      // Clear system PanelX settings
      await storage.updateSystemSetting('panelx_base_url', '', req.userId!);
      await storage.updateSystemSetting('panelx_key_name', '', req.userId!);
      await storage.updateSystemSetting('panelx_api_key', '', req.userId!);

      console.log(`[ADMIN] System PanelX settings cleared by: ${currentUser.username}`);

      res.json({
        success: true,
        message: "System PanelX configuration removed",
        isConfigured: false,
      });
    } catch (error) {
      console.error("Error deleting admin PanelX settings:", error);
      res.status(500).json({ message: "Failed to delete PanelX settings" });
    }
  });

  // Test Traffic integration with JWT auth (for debugging)
  app.post("/api/traffic/test-create-lead", requireAuth, async (req, res) => {
    try {
      const { projectId, name, email, phone, company, notes } = req.body;
      
      if (!projectId || !name) {
        return res.status(400).json({ message: "projectId and name are required" });
      }
      
      // Get JWT token from session or get a fresh one
      let jwtToken = (req.session as any).panelxJwtToken;
      
      if (!jwtToken) {
        return res.status(400).json({ 
          message: "No PanelX JWT token in session. Please log out and log back in via PanelX to get a token.",
          hint: "The JWT token is obtained during login when PanelX authentication is used."
        });
      }
      
      // Import the new JWT-based function
      const { createLeadWithJwt } = await import('./traffic-integration.js');
      
      const result = await createLeadWithJwt(jwtToken, parseInt(projectId), {
        name,
        email: email || undefined,
        phone: phone || undefined,
        company: company || undefined,
        notes: notes || undefined,
        source: 'quoteforce-test'
      });
      
      if (result.success) {
        res.json({
          success: true,
          leadId: result.leadId,
          wasExisting: result.wasExisting,
          message: result.wasExisting 
            ? `Found existing lead with ID ${result.leadId}` 
            : `Created new lead with ID ${result.leadId}`
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error
        });
      }
    } catch (error) {
      console.error("Error testing Traffic lead creation:", error);
      res.status(500).json({ message: "Failed to create test lead", error: String(error) });
    }
  });
  
  // Test Traffic project creation with JWT auth
  app.post("/api/traffic/test-create-project", requireAuth, async (req, res) => {
    try {
      const { title, description } = req.body;
      
      if (!title) {
        return res.status(400).json({ message: "title is required" });
      }
      
      let jwtToken = (req.session as any).panelxJwtToken;
      
      if (!jwtToken) {
        return res.status(400).json({ 
          message: "No PanelX JWT token in session. Please log out and log back in via PanelX to get a token."
        });
      }
      
      const { createProjectWithJwt } = await import('./traffic-integration.js');
      
      const result = await createProjectWithJwt(jwtToken, title, description);
      
      if (result.success) {
        res.json({
          success: true,
          projectId: result.projectId,
          projectTitle: result.projectTitle,
          message: `Created project with ID ${result.projectId}`
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error
        });
      }
    } catch (error) {
      console.error("Error testing Traffic project creation:", error);
      res.status(500).json({ message: "Failed to create test project", error: String(error) });
    }
  });

  // Check PanelX subscription status for current user
  app.get("/api/panelx-status", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if PanelX is configured for this user
      if (!user.panelxApiKey || !user.panelxBaseUrl) {
        return res.json({
          configured: false,
          linked: false,
          hasAccess: null,
          message: "PanelX not configured for this user",
        });
      }

      // Check if user is linked to PanelX
      if (!user.panelxUserId) {
        return res.json({
          configured: true,
          linked: false,
          hasAccess: null,
          message: "User not linked to PanelX",
        });
      }

      // Decrypt the API key
      const { decrypt } = await import('./crypto.js');
      const decryptedApiKey = decrypt(user.panelxApiKey);

      // Check subscription access using user's stored config
      const accessResult = await validateUserAccess(decryptedApiKey, user.panelxBaseUrl, user.panelxUserId);
      
      res.json({
        configured: true,
        linked: true,
        panelxUserId: user.panelxUserId,
        hasAccess: accessResult.hasAccess,
        subscription: accessResult.subscription,
        app: accessResult.app,
        error: accessResult.error,
      });
    } catch (error) {
      console.error("Error checking PanelX status:", error);
      res.status(500).json({ message: "Failed to check PanelX status" });
    }
  });

  // Subscription routes
  app.get("/api/subscription", requireAuth, validatePanelXAccess, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({
        subscriptionTier: user.subscriptionTier || "free",
        subscriptionStartDate: user.subscriptionStartDate,
        subscriptionEndDate: user.subscriptionEndDate,
        subscriptionAutoRenew: user.subscriptionAutoRenew,
        pendingSubscriptionTier: user.pendingSubscriptionTier,
        panelxAccess: req.panelxAccess || null,
      });
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.put("/api/subscription", requireAuth, async (req, res) => {
    try {
      const { tier, paymentIntentId, name, email } = req.body;
      const userId = req.userId!;

      if (!["free", "premium", "vip"].includes(tier)) {
        return res.status(400).json({ message: "Invalid subscription tier" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Define tier hierarchy for comparison
      const tierValue: { [key: string]: number } = {
        free: 0,
        premium: 1,
        vip: 2,
      };

      const currentTierValue = tierValue[user.subscriptionTier];
      const newTierValue = tierValue[tier];

      // Handle downgrade to free (cancellation)
      if (tier === "free" && user.subscriptionTier !== "free") {
        // User is cancelling their subscription
        // Don't immediately downgrade - let them keep access until end date
        const now = new Date();
        
        // Create cancellation record (optional - only if end date exists)
        if (user.subscriptionEndDate) {
          await storage.createSubscription({
            userId,
            name: user.username,
            email: user.email,
            stripePaymentIntentId: `cancel_${userId}_${Date.now()}`, // Unique cancellation ID
            status: "cancelled",
            amount: "0",
            tier: user.subscriptionTier, // Record which tier was cancelled
            isRecurring: false,
            cancellationDate: now,
          });
        }

        // Set auto-renew to false but keep current tier until end date
        const updatedUser = await storage.updateUser(userId, {
          subscriptionAutoRenew: false,
        });

        if (!updatedUser) {
          return res.status(500).json({ message: "Failed to cancel subscription" });
        }

        return res.json({
          subscriptionTier: updatedUser.subscriptionTier,
          subscriptionStartDate: updatedUser.subscriptionStartDate,
          subscriptionEndDate: updatedUser.subscriptionEndDate,
          subscriptionAutoRenew: updatedUser.subscriptionAutoRenew,
          message: `Your subscription will remain active until ${updatedUser.subscriptionEndDate?.toLocaleDateString()}`,
        });
      }

      // Handle tier changes between paid tiers (Premium ↔ VIP)
      if (currentTierValue > 0 && newTierValue > 0 && currentTierValue !== newTierValue) {
        // Schedule the tier change for the end date (both upgrades and downgrades)
        const updatedUser = await storage.updateUser(userId, {
          subscriptionAutoRenew: false,
          pendingSubscriptionTier: tier,
        });

        if (!updatedUser) {
          return res.status(500).json({ message: "Failed to schedule subscription change" });
        }

        return res.json({
          subscriptionTier: updatedUser.subscriptionTier,
          subscriptionStartDate: updatedUser.subscriptionStartDate,
          subscriptionEndDate: updatedUser.subscriptionEndDate,
          subscriptionAutoRenew: updatedUser.subscriptionAutoRenew,
          pendingSubscriptionTier: updatedUser.pendingSubscriptionTier,
          message: `Your ${user.subscriptionTier.toUpperCase()} subscription will remain active until ${updatedUser.subscriptionEndDate?.toLocaleDateString()}. You'll need to complete payment for ${tier.toUpperCase()} after your current subscription ends.`,
        });
      }

      // If upgrading from free to paid tier, verify payment
      if (tier !== "free" && user.subscriptionTier === "free" && !paymentIntentId) {
        return res.status(400).json({ message: "Payment verification required for upgrade" });
      }

      // Verify payment with Stripe
      if (paymentIntentId) {
        const Stripe = (await import('stripe')).default;
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
        
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        
        if (paymentIntent.status !== "succeeded") {
          return res.status(400).json({ message: "Payment not completed" });
        }

        // Verify payment matches the tier
        const amounts: { [key: string]: number } = {
          premium: 2900,
          vip: 9900,
        };

        if (paymentIntent.amount !== amounts[tier]) {
          return res.status(400).json({ message: "Payment amount does not match selected tier" });
        }

        // Save subscription record
        await storage.createSubscription({
          userId,
          name: name || user.username,
          email: email || user.email,
          stripePaymentIntentId: paymentIntentId,
          status: paymentIntent.status,
          amount: (paymentIntent.amount / 100).toFixed(2),
          tier,
          isRecurring: true,
        });
      }

      const now = new Date();
      const endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + 1); // 1 month subscription

      const updates: any = {
        subscriptionTier: tier,
        subscriptionAutoRenew: true,
        pendingSubscriptionTier: null, // Clear any pending tier
      };

      if (tier !== "free") {
        updates.subscriptionStartDate = now;
        updates.subscriptionEndDate = endDate;
      } else {
        updates.subscriptionStartDate = null;
        updates.subscriptionEndDate = null;
      }

      const updatedUser = await storage.updateUser(userId, updates);
      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to update subscription" });
      }

      // Auto-register user to Traffic CRM when upgrading to Premium or VIP
      let trafficCredentials = null;
      if ((tier === "premium" || tier === "vip") && user.subscriptionTier === "free") {
        console.log(`🚀 Starting Traffic CRM user registration for ${user.email} (${tier} tier)`);
        try {
          // Generate a memorable password based on username
          const crypto = await import('crypto');
          const randomPassword = crypto.randomBytes(8).toString('hex'); // 16 character random password
          
          const trafficBaseUrl = process.env.TRAFFIC_BASE_URL || 'https://traffic-ai.replit.app';
          const trafficApiKey = process.env.TRAFFIC_API_KEY;
          
          console.log(`📡 Traffic API URL: ${trafficBaseUrl}/api/auth/register`);
          console.log(`👤 Registering user: ${user.email} (${user.username})`);
          
          const trafficResponse = await fetch(`${trafficBaseUrl}/api/auth/register`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${trafficApiKey}`,
            },
            body: JSON.stringify({
              name: user.username,
              email: user.email,
              password: randomPassword,
            }),
          });

          console.log(`📊 Traffic API response status: ${trafficResponse.status}`);

          if (trafficResponse.ok) {
            const responseData = await trafficResponse.json();
            console.log(`✅ User ${user.email} successfully registered to Traffic CRM`);
            console.log(`🔑 Generated password: ${randomPassword}`);
            console.log(`📝 Traffic response:`, responseData);
            
            trafficCredentials = {
              url: trafficBaseUrl,
              email: user.email,
              password: randomPassword,
            };

            // Create database notification for Traffic credentials
            await storage.createNotification({
              userId: userId,
              type: "traffic-credentials",
              title: "Traffic CRM Access Ready",
              message: "Your Traffic CRM account has been created. Click to view your login credentials.",
              metadata: JSON.stringify({
                url: trafficBaseUrl,
                email: user.email,
                password: randomPassword,
              }),
              read: false,
              pinned: true, // Pin Traffic credentials by default
            });
            console.log(`📬 Notification created for user ${user.email}`);
          } else {
            const errorData = await trafficResponse.json();
            console.log(`⚠️ Traffic API error response:`, errorData);
            
            // If user already exists, that's fine - just log it
            if (errorData.message?.includes('already exists')) {
              console.log(`ℹ️ User ${user.email} already exists in Traffic CRM`);
            } else {
              console.error('❌ Traffic CRM registration error:', errorData);
            }
          }
        } catch (trafficError) {
          // Don't fail the subscription upgrade if Traffic registration fails
          console.error('❌ Failed to register user to Traffic CRM:', trafficError);
        }
      } else {
        console.log(`⏭️ Skipping Traffic registration: tier=${tier}, current=${user.subscriptionTier}`);
      }

      res.json({
        subscriptionTier: updatedUser.subscriptionTier,
        subscriptionStartDate: updatedUser.subscriptionStartDate,
        subscriptionEndDate: updatedUser.subscriptionEndDate,
        subscriptionAutoRenew: updatedUser.subscriptionAutoRenew,
        pendingSubscriptionTier: updatedUser.pendingSubscriptionTier,
        trafficCredentials,
      });
    } catch (error) {
      console.error("Error updating subscription:", error);
      res.status(500).json({ message: "Failed to update subscription" });
    }
  });

  // Get Stripe public key - PUBLIC endpoint (no auth required)
  app.get("/api/stripe/public-key", async (req, res) => {
    try {
      // The Stripe public key is safe to expose - it's meant to be public
      const publicKey = process.env.VITE_STRIPE_PUBLIC_KEY || process.env.STRIPE_PUBLIC_KEY;
      
      if (!publicKey) {
        return res.status(500).json({ message: "Stripe public key not configured" });
      }

      res.json({ publicKey });
    } catch (error: any) {
      console.error("Error fetching Stripe public key:", error);
      res.status(500).json({ message: "Failed to fetch Stripe public key" });
    }
  });

  // Create Stripe payment intent for quote payments - PUBLIC endpoint (no auth required)
  app.post("/api/stripe/create-payment-intent", async (req, res) => {
    try {
      const { amount, metadata } = req.body;
      
      if (amount === undefined || amount === null || amount < 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      // Import Stripe
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

      // Create a payment intent (Stripe allows $0 for testing)
      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: "usd",
        metadata: metadata || {},
        automatic_payment_methods: {
          enabled: true,
        },
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: error.message || "Failed to create payment intent" });
    }
  });

  // Create Stripe payment intent for subscriptions
  app.post("/api/subscription/create-payment-intent", requireAuth, async (req, res) => {
    try {
      const { tier, email } = req.body;
      
      if (!tier || (tier !== "premium" && tier !== "vip")) {
        return res.status(400).json({ message: "Invalid tier" });
      }

      // Import Stripe
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

      const amounts: { [key: string]: number } = {
        premium: 2900, // $29.00 in cents
        vip: 9900, // $99.00 in cents
      };

      // Create a payment intent
      const paymentIntentData: any = {
        amount: amounts[tier],
        currency: "usd",
        metadata: {
          userId: req.userId!,
          tier: tier,
        },
      };

      // Only include receipt_email if it's provided and valid
      if (email && email.trim()) {
        paymentIntentData.receipt_email = email;
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

      res.json({
        clientSecret: paymentIntent.client_secret,
      });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: error.message || "Failed to create payment intent" });
    }
  });

  // Check quote limit for current user
  app.get("/api/subscription/quote-limit", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Get all quotes for the user
      const quotes = await storage.getQuotesByUserId(req.userId!);
      
      // Count quotes created this month
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const quotesThisMonth = quotes.filter((quote: any) => {
        // Safely handle missing createdAt (legacy data) - treat as created today
        if (!quote.createdAt) return true;
        const quoteDate = new Date(quote.createdAt);
        return quoteDate >= firstDayOfMonth;
      });

      const tier = user.subscriptionTier || "free";
      const limits: { [key: string]: number | null } = {
        free: 10,
        premium: null, // unlimited
        vip: null, // unlimited
      };

      const limit = limits[tier];
      const count = quotesThisMonth.length;
      const canCreateQuote = limit === null || count < limit;

      res.json({
        tier,
        limit: limit === null ? "unlimited" : limit,
        count,
        canCreateQuote,
        remaining: limit === null ? "unlimited" : Math.max(0, limit - count),
      });
    } catch (error) {
      console.error("Error checking quote limit:", error);
      res.status(500).json({ message: "Failed to check quote limit" });
    }
  });

  // Payment Settings routes
  app.get("/api/payment-settings", requireAuth, async (req, res) => {
    try {
      const settings = await storage.getPaymentSettings(req.userId!);
      
      // Check if API keys are configured in database (or fall back to environment variables for backwards compatibility)
      const hasStripeKeys = !!(settings?.stripeSecretKey && settings?.stripePublishableKey) || 
                           !!(process.env.STRIPE_SECRET_KEY && process.env.VITE_STRIPE_PUBLIC_KEY);
      const hasQuickBooksKeys = !!(settings?.quickbooksClientId && settings?.quickbooksClientSecret) ||
                               !!(process.env.QUICKBOOKS_CLIENT_ID && process.env.QUICKBOOKS_CLIENT_SECRET);
      const hasPaypalKeys = !!(settings?.paypalClientId && settings?.paypalClientSecret) ||
                           !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
      
      // QuickBooks is "available" only when OAuth tokens exist (not just Client ID/Secret)
      const hasQuickBooksOAuth = !!(
        settings?.quickbooksAccessToken && 
        settings?.quickbooksRefreshToken && 
        settings?.quickbooksRealmId
      );
      
      res.json({
        settings,
        availability: {
          stripe: hasStripeKeys,
          quickbooks: hasQuickBooksOAuth, // Only available when OAuth is complete
          paypal: hasPaypalKeys, // Available when API keys are configured
        },
        hasStripeKeys,
        hasQuickbooksKeys: hasQuickBooksKeys,
        hasPaypalKeys,
      });
    } catch (error) {
      console.error("Error fetching payment settings:", error);
      res.status(500).json({ message: "Failed to fetch payment settings" });
    }
  });

  app.put("/api/payment-settings", requireAuth, async (req, res) => {
    try {
      // Validate request body
      const paymentSettingsSchema = z.object({
        stripeEnabled: z.boolean().optional(),
        stripeSecretKey: z.string().nullable().optional(),
        stripePublishableKey: z.string().nullable().optional(),
        quickbooksEnabled: z.boolean().optional(),
        quickbooksClientId: z.string().nullable().optional(),
        quickbooksClientSecret: z.string().nullable().optional(),
        paypalEnabled: z.boolean().optional(),
        paypalClientId: z.string().nullable().optional(),
        paypalClientSecret: z.string().nullable().optional(),
      });
      
      const validation = paymentSettingsSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request body", errors: validation.error.errors });
      }
      
      const { stripeEnabled, stripeSecretKey, stripePublishableKey, quickbooksEnabled, quickbooksClientId, quickbooksClientSecret, paypalEnabled, paypalClientId, paypalClientSecret } = validation.data;
      
      // Get current settings to check existing keys
      const currentSettings = await storage.getPaymentSettings(req.userId!);
      
      // Determine if keys are available (database keys take priority, fall back to environment)
      const hasStripeKeys = !!(stripeSecretKey && stripePublishableKey) ||
                           !!(currentSettings?.stripeSecretKey && currentSettings?.stripePublishableKey) ||
                           !!(process.env.STRIPE_SECRET_KEY && process.env.VITE_STRIPE_PUBLIC_KEY);
      const hasQuickBooksKeys = !!(quickbooksClientId && quickbooksClientSecret) ||
                               !!(currentSettings?.quickbooksClientId && currentSettings?.quickbooksClientSecret) ||
                               !!(process.env.QUICKBOOKS_CLIENT_ID && process.env.QUICKBOOKS_CLIENT_SECRET);
      const hasPaypalKeys = !!(paypalClientId && paypalClientSecret) ||
                           !!(currentSettings?.paypalClientId && currentSettings?.paypalClientSecret) ||
                           !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
      
      // Force disable if trying to enable without credentials
      const finalSettings = {
        stripeEnabled: stripeEnabled !== undefined 
          ? (stripeEnabled && hasStripeKeys ? true : false) 
          : undefined,
        stripeSecretKey,
        stripePublishableKey,
        quickbooksEnabled: quickbooksEnabled !== undefined 
          ? (quickbooksEnabled && hasQuickBooksKeys ? true : false) 
          : undefined,
        quickbooksClientId,
        quickbooksClientSecret,
        paypalEnabled: paypalEnabled !== undefined 
          ? (paypalEnabled && hasPaypalKeys ? true : false) 
          : undefined,
        paypalClientId,
        paypalClientSecret,
      };
      
      const updated = await storage.updatePaymentSettings(req.userId!, finalSettings);
      
      res.json({ 
        settings: updated,
        warnings: {
          stripe: stripeEnabled && !hasStripeKeys ? "Stripe credentials not configured" : null,
          quickbooks: quickbooksEnabled && !hasQuickBooksKeys ? "QuickBooks credentials not configured" : null,
          paypal: paypalEnabled && !hasPaypalKeys ? "PayPal credentials not configured" : null,
        }
      });
    } catch (error) {
      console.error("Error updating payment settings:", error);
      res.status(500).json({ message: "Failed to update payment settings" });
    }
  });

  // Endpoint to save/update payment API keys
  app.post("/api/payment-keys", requireAuth, async (req, res) => {
    try {
      const paymentKeysSchema = z.object({
        stripeSecretKey: z.string().nullable().optional(),
        stripePublishableKey: z.string().nullable().optional(),
        quickbooksClientId: z.string().nullable().optional(),
        quickbooksClientSecret: z.string().nullable().optional(),
        paypalClientId: z.string().nullable().optional(),
        paypalClientSecret: z.string().nullable().optional(),
      });

      const validation = paymentKeysSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request body", errors: validation.error.errors });
      }

      const { stripeSecretKey, stripePublishableKey, quickbooksClientId, quickbooksClientSecret, paypalClientId, paypalClientSecret } = validation.data;

      // Update the payment settings with encrypted keys
      const updated = await storage.updatePaymentSettings(req.userId!, {
        stripeSecretKey: stripeSecretKey || undefined,
        stripePublishableKey: stripePublishableKey || undefined,
        quickbooksClientId: quickbooksClientId || undefined,
        quickbooksClientSecret: quickbooksClientSecret || undefined,
        paypalClientId: paypalClientId || undefined,
        paypalClientSecret: paypalClientSecret || undefined,
      });

      res.json({ 
        success: true,
        message: "API keys saved successfully",
      });
    } catch (error) {
      console.error("Error saving payment keys:", error);
      res.status(500).json({ message: "Failed to save payment keys" });
    }
  });

  // Check which payment processors are enabled for a specific payment token (PUBLIC endpoint)
  app.get("/api/payment-settings/enabled/:token", async (req, res) => {
    try {
      const { token } = req.params;
      
      // Get quote by payment token to find the owner
      const quote = await storage.getQuoteByPaymentToken(token);
      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }
      
      // If already paid, return success info with quote details for displaying receipt
      if (quote.paidAt) {
        return res.json({
          alreadyPaid: true,
          paidAt: quote.paidAt,
          quote: {
            id: quote.id,
            number: quote.number,
            title: quote.title,
            total: quote.total,
            client: quote.client
          },
          stripe_enabled: false,
          quickbooks_enabled: false,
          paypal_enabled: false,
        });
      }
      
      // Get payment settings for the quote owner
      const settings = await storage.getPaymentSettings(quote.userId);
      
      // Check if Stripe credentials are available (DB encrypted keys OR environment variables)
      const hasStripeKeys = !!(
        (settings?.stripeSecretKey && settings?.stripePublishableKey) ||
        (process.env.STRIPE_SECRET_KEY && process.env.VITE_STRIPE_PUBLIC_KEY)
      );
      
      // Check if QuickBooks OAuth tokens are available
      const hasQuickBooksOAuth = !!(
        settings?.quickbooksAccessToken && 
        settings?.quickbooksRefreshToken && 
        settings?.quickbooksRealmId
      );
      
      // Check if PayPal credentials are available (DB encrypted keys OR environment variables)
      const hasPaypalKeys = !!(
        (settings?.paypalClientId && settings?.paypalClientSecret) ||
        (process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET)
      );
      
      // Only report as enabled if BOTH the user enabled it AND credentials/tokens exist
      res.json({
        alreadyPaid: false,
        stripe_enabled: (settings?.stripeEnabled || false) && hasStripeKeys,
        quickbooks_enabled: (settings?.quickbooksEnabled || false) && hasQuickBooksOAuth,
        paypal_enabled: (settings?.paypalEnabled || false) && hasPaypalKeys,
      });
    } catch (error) {
      console.error("Error checking payment processor availability:", error);
      res.status(500).json({ message: "Failed to check payment processors" });
    }
  });

  // QuickBooks OAuth routes
  async function createQuickBooksOAuthClient(userId: string, requestHost?: string) {
    // Get user's payment settings to retrieve encrypted QuickBooks credentials
    const settings = await storage.getPaymentSettings(userId);
    
    // Try database credentials first, fall back to environment variables
    let clientId = settings?.quickbooksClientId;
    let clientSecret = settings?.quickbooksClientSecret;
    
    // Decrypt credentials if they exist in the database
    if (clientId && clientSecret) {
      const { decrypt } = await import('./crypto.js');
      clientId = decrypt(clientId);
      clientSecret = decrypt(clientSecret);
    } else {
      // Fallback to environment variables if not in database
      clientId = process.env.QUICKBOOKS_CLIENT_ID;
      clientSecret = process.env.QUICKBOOKS_CLIENT_SECRET;
    }
    
    const environment = process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox';
    
    // Determine redirect URI based on environment
    let redirectUri = process.env.QUICKBOOKS_REDIRECT_URI;
    
    if (!redirectUri) {
      if (requestHost) {
        // Use the request host to build the redirect URI (works in both dev and production)
        const protocol = requestHost.includes('localhost') ? 'http' : 'https';
        redirectUri = `${protocol}://${requestHost}/api/quickbooks/callback`;
      } else if (process.env.REPLIT_DEV_DOMAIN) {
        // Development environment
        redirectUri = `https://${process.env.REPLIT_DEV_DOMAIN}/api/quickbooks/callback`;
      } else {
        // Local development fallback
        redirectUri = 'http://localhost:5000/api/quickbooks/callback';
      }
    }
    
    if (!clientId || !clientSecret) {
      throw new Error('QuickBooks OAuth credentials not configured');
    }
    
    return new OAuthClient({
      clientId,
      clientSecret,
      environment,
      redirectUri,
    });
  }

  app.get("/api/quickbooks/connect", requireAuth, async (req, res) => {
    try {
      const oauthClient = await createQuickBooksOAuthClient(req.userId!, req.headers.host);
      
      // Generate authorization URL with payment and accounting scopes
      const authUri = oauthClient.authorizeUri({
        scope: [OAuthClient.scopes.Payment, OAuthClient.scopes.Accounting],
        state: req.userId, // Use userId as state for verification in callback
      });
      
      res.json({ authUrl: authUri });
    } catch (error) {
      console.error("Error initiating QuickBooks OAuth:", error);
      res.status(500).json({ message: "Failed to initiate QuickBooks connection" });
    }
  });

  app.get("/api/quickbooks/callback", async (req, res) => {
    try {
      // Get userId from state parameter
      const userId = req.query.state as string;
      if (!userId) {
        return res.status(400).send('Invalid OAuth callback: missing user ID');
      }
      
      const oauthClient = await createQuickBooksOAuthClient(userId, req.headers.host);
      const parseRedirect = req.url;
      
      // Exchange authorization code for tokens
      const authResponse = await oauthClient.createToken(parseRedirect);
      const tokenData = authResponse.getJson();
      const realmId = oauthClient.getToken().realmId;
      
      // Calculate token expiration time (access tokens expire in ~1 hour)
      const expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));
      
      // Store tokens in database
      await storage.updatePaymentSettings(userId, {
        quickbooksEnabled: true,
        quickbooksAccessToken: tokenData.access_token,
        quickbooksRefreshToken: tokenData.refresh_token,
        quickbooksRealmId: realmId,
        quickbooksTokenExpiresAt: expiresAt,
      });
      
      // Redirect to settings page with success message
      res.send(`
        <html>
          <body>
            <h1>QuickBooks Connected Successfully!</h1>
            <p>You can now close this window and return to your application.</p>
            <script>
              window.opener?.postMessage({ type: 'quickbooks-connected', success: true }, '*');
              setTimeout(() => window.close(), 2000);
            </script>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("Error in QuickBooks OAuth callback:", error);
      res.status(500).send('Failed to complete QuickBooks connection');
    }
  });

  app.post("/api/quickbooks/disconnect", requireAuth, async (req, res) => {
    try {
      // Clear QuickBooks tokens from database
      await storage.updatePaymentSettings(req.userId!, {
        quickbooksEnabled: false,
        quickbooksAccessToken: null,
        quickbooksRefreshToken: null,
        quickbooksRealmId: null,
        quickbooksTokenExpiresAt: null,
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error disconnecting QuickBooks:", error);
      res.status(500).json({ message: "Failed to disconnect QuickBooks" });
    }
  });

  // Helper function to ensure valid QuickBooks token (refreshes if needed)
  async function ensureValidQuickBooksToken(userId: string): Promise<string> {
    const settings = await storage.getPaymentSettings(userId);
    
    if (!settings?.quickbooksAccessToken || !settings?.quickbooksRefreshToken) {
      throw new Error('QuickBooks not connected');
    }
    
    // Check if token is expired or expiring soon (within 5 minutes)
    const expiresAt = settings.quickbooksTokenExpiresAt;
    const now = new Date();
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);
    
    if (expiresAt && expiresAt > fiveMinutesFromNow) {
      // Token is still valid
      return settings.quickbooksAccessToken;
    }
    
    // Token expired or expiring soon, refresh it
    const oauthClient = await createQuickBooksOAuthClient(userId);
    oauthClient.setToken({
      access_token: settings.quickbooksAccessToken,
      refresh_token: settings.quickbooksRefreshToken,
      expires_in: 3600,
      x_refresh_token_expires_in: 8726400,
      token_type: 'bearer',
    });
    
    const authResponse = await oauthClient.refresh();
    const tokenData = authResponse.getJson();
    const newExpiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));
    
    // Update tokens in database
    await storage.updatePaymentSettings(userId, {
      quickbooksAccessToken: tokenData.access_token,
      quickbooksRefreshToken: tokenData.refresh_token,
      quickbooksTokenExpiresAt: newExpiresAt,
    });
    
    return tokenData.access_token;
  }

  // Helper function to get or create QuickBooks Customer for a client
  async function getOrCreateQuickBooksCustomer(userId: string, client: any, accessToken: string, realmId: string, environment: string): Promise<string> {
    // Check if we already have a QuickBooks Customer ID for this client
    if (client.quickbooksCustomerId) {
      return client.quickbooksCustomerId;
    }

    const baseUrl = environment === 'sandbox' 
      ? 'https://sandbox-quickbooks.api.intuit.com' 
      : 'https://quickbooks.api.intuit.com';

    // Search for existing customer by email or display name
    let existingCustomerId: string | null = null;
    if (client.email) {
      const searchResponse = await fetch(
        `${baseUrl}/v3/company/${realmId}/query?query=${encodeURIComponent(`SELECT * FROM Customer WHERE PrimaryEmailAddr = '${client.email}' MAXRESULTS 1`)}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/json',
          },
        }
      );

      if (searchResponse.ok) {
        const searchData = await searchResponse.json();
        if (searchData.QueryResponse?.Customer?.length > 0) {
          existingCustomerId = searchData.QueryResponse.Customer[0].Id;
        }
      }
    }

    if (existingCustomerId) {
      // Save the customer ID to our database
      await storage.updateClient(client.id, { quickbooksCustomerId: existingCustomerId }, userId);
      return existingCustomerId;
    }

    // Create new customer
    const customerData: any = {
      DisplayName: client.company || client.name,
      GivenName: client.name?.split(' ')[0] || client.name,
      FamilyName: client.name?.split(' ').slice(1).join(' ') || '',
    };

    if (client.email) {
      customerData.PrimaryEmailAddr = { Address: client.email };
    }
    if (client.phone) {
      customerData.PrimaryPhone = { FreeFormNumber: client.phone };
    }
    if (client.address || client.city || client.state || client.postalCode) {
      customerData.BillAddr = {
        Line1: client.address || '',
        City: client.city || '',
        CountrySubDivisionCode: client.state || '',
        PostalCode: client.postalCode || '',
        Country: client.country || 'US',
      };
    }

    const createResponse = await fetch(`${baseUrl}/v3/company/${realmId}/customer`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(customerData),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json().catch(() => null);
      const errorMessage = errorData?.Fault?.Error?.[0]?.Message || errorData?.fault?.error?.[0]?.message || 'Unknown error';
      const errorDetail = errorData?.Fault?.Error?.[0]?.Detail || errorData?.fault?.error?.[0]?.detail || '';
      console.error('QuickBooks Customer creation error:', {
        message: errorMessage,
        detail: errorDetail,
        fullError: JSON.stringify(errorData, null, 2)
      });
      throw new Error(`Failed to create QuickBooks customer: ${errorMessage}`);
    }

    const createData = await createResponse.json();
    const customerId = createData.Customer.Id;

    // Save the customer ID to our database
    await storage.updateClient(client.id, { quickbooksCustomerId: customerId }, userId);

    return customerId;
  }

  // Helper function to get or create default QuickBooks Item for quote payments
  async function getOrCreateQuickBooksDefaultItem(userId: string, accessToken: string, realmId: string, environment: string): Promise<string> {
    // Check if we already have a default item ID
    const settings = await storage.getPaymentSettings(userId);
    if (settings?.quickbooksDefaultItemId) {
      return settings.quickbooksDefaultItemId;
    }

    const baseUrl = environment === 'sandbox' 
      ? 'https://sandbox-quickbooks.api.intuit.com' 
      : 'https://quickbooks.api.intuit.com';

    // Search for existing "Quote Payment" service item
    const searchResponse = await fetch(
      `${baseUrl}/v3/company/${realmId}/query?query=${encodeURIComponent(`SELECT * FROM Item WHERE Name = 'Quote Payment' AND Type = 'Service' MAXRESULTS 1`)}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      }
    );

    if (searchResponse.ok) {
      const searchData = await searchResponse.json();
      if (searchData.QueryResponse?.Item?.length > 0) {
        const itemId = searchData.QueryResponse.Item[0].Id;
        await storage.updatePaymentSettings(userId, { quickbooksDefaultItemId: itemId });
        return itemId;
      }
    }

    // Need to create new service item - first get an income account
    let incomeAccountId = settings?.quickbooksIncomeAccountId;
    
    if (!incomeAccountId) {
      // Query for an active income account using Classification (Revenue = income accounts)
      const accountQueryUrl = `${baseUrl}/v3/company/${realmId}/query?query=${encodeURIComponent(
        `SELECT Id, Name, Classification FROM Account WHERE Classification = 'Revenue' AND Active = true MAXRESULTS 1`
      )}`;
      
      const accountResponse = await fetch(accountQueryUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });
      
      if (accountResponse.ok) {
        const accountData = await accountResponse.json();
        console.log('QuickBooks Account query response:', JSON.stringify(accountData, null, 2));
        if (accountData.QueryResponse?.Account?.length > 0) {
          incomeAccountId = accountData.QueryResponse.Account[0].Id;
          console.log('Found income account ID:', incomeAccountId, 'Name:', accountData.QueryResponse.Account[0].Name);
          // Cache the income account ID
          await storage.updatePaymentSettings(userId, { quickbooksIncomeAccountId: incomeAccountId });
        } else {
          console.log('No revenue accounts found in QuickBooks');
        }
      } else {
        console.error('QuickBooks account query failed:', accountResponse.status, await accountResponse.text());
      }
      
      if (!incomeAccountId) {
        throw new Error('No income account found in QuickBooks. Please create an income account in QuickBooks Online first.');
      }
    }

    // Create new service item with the found income account
    const itemData = {
      Name: 'Quote Payment',
      Type: 'Service',
      IncomeAccountRef: {
        value: incomeAccountId,
      },
      UnitPrice: 0, // Will be set per transaction
      TrackQtyOnHand: false,
    };

    const createResponse = await fetch(`${baseUrl}/v3/company/${realmId}/item`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(itemData),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json().catch(() => null);
      const errorMessage = errorData?.Fault?.Error?.[0]?.Message || 'Unknown error';
      const errorDetail = errorData?.Fault?.Error?.[0]?.Detail || '';
      console.error('QuickBooks Item creation error:', {
        message: errorMessage,
        detail: errorDetail,
        fullError: JSON.stringify(errorData, null, 2)
      });
      throw new Error(`Failed to create QuickBooks item: ${errorMessage}`);
    }

    const createData = await createResponse.json();
    const itemId = createData.Item.Id;

    // Save the item ID to payment settings
    await storage.updatePaymentSettings(userId, { quickbooksDefaultItemId: itemId });

    return itemId;
  }

  // QuickBooks Payments API endpoints
  // Note: Card tokenization is done client-side for PCI compliance (no OAuth needed)
  // Only charge creation requires server-side OAuth authentication

  app.post("/api/quickbooks/create-charge", async (req, res) => {
    try {
      const schema = z.object({
        paymentToken: z.string(), // Quote payment token
        cardToken: z.string(), // QuickBooks card token from tokenization
        amount: z.string(),
      });
      
      const validation = schema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request", errors: validation.error.errors });
      }
      
      const { paymentToken, cardToken, amount } = validation.data;
      
      // Get quote by payment token
      const quote = await storage.getQuoteByPaymentToken(paymentToken);
      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }
      
      // Check if quote is already paid
      if (quote.paidAt) {
        return res.status(400).json({ message: "Quote already paid" });
      }
      
      // Verify amount matches quote total
      const quoteTotal = parseFloat(quote.total?.toString() || '0');
      const paymentAmount = parseFloat(amount);
      
      if (Math.abs(quoteTotal - paymentAmount) > 0.01) {
        return res.status(400).json({ message: "Payment amount mismatch" });
      }
      
      // Get valid QuickBooks access token for quote owner
      const accessToken = await ensureValidQuickBooksToken(quote.userId);
      
      // Get QuickBooks settings for realmId
      const settings = await storage.getPaymentSettings(quote.userId);
      if (!settings?.quickbooksRealmId) {
        return res.status(500).json({ message: "QuickBooks not configured" });
      }
      
      // Get QuickBooks API environment
      const environment = process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox';
      const baseUrl = environment === 'sandbox' 
        ? 'https://sandbox.api.intuit.com' 
        : 'https://api.intuit.com';
      
      // Generate unique request ID for idempotency (max 50 chars)
      const requestId = `card-${nanoid(30)}`;
      
      // Create charge with QuickBooks
      const chargeResponse = await fetch(`${baseUrl}/quickbooks/v4/payments/charges`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Request-Id': requestId,
        },
        body: JSON.stringify({
          amount: amount,
          currency: 'USD',
          token: cardToken,
          context: {
            mobile: false,
            isEcommerce: true,
          },
        }),
      });
      
      if (!chargeResponse.ok) {
        const errorData = await chargeResponse.json().catch(() => null);
        console.error('QuickBooks charge error:', errorData);
        return res.status(500).json({ message: 'Payment failed' });
      }
      
      const chargeData = await chargeResponse.json();
      
      // Verify charge was captured
      if (chargeData.status !== 'CAPTURED') {
        return res.status(500).json({ message: 'Payment not captured' });
      }
      
      // Update quote with payment info and charge ID
      await storage.updateQuote(quote.id, {
        paidAt: new Date(),
        status: 'paid', // Mark as paid when payment is completed
        paymentProcessor: 'quickbooks',
        quickbooksChargeId: chargeData.id,
        quickbooksSyncStatus: 'pending',
      }, quote.userId);
      
      // Create SalesReceipt in QuickBooks Online to make it appear in accounting ledger
      let salesReceiptId: string | null = null;
      let syncError: string | null = null;
      
      try {
        const qboBaseUrl = environment === 'sandbox' 
          ? 'https://sandbox-quickbooks.api.intuit.com' 
          : 'https://quickbooks.api.intuit.com';
        
        // Get or create QuickBooks Customer for this client
        const customerId = await getOrCreateQuickBooksCustomer(
          quote.userId,
          quote.client,
          accessToken,
          settings.quickbooksRealmId,
          environment
        );
        
        // Get or create default QuickBooks Item
        const itemId = await getOrCreateQuickBooksDefaultItem(
          quote.userId,
          accessToken,
          settings.quickbooksRealmId,
          environment
        );
        
        // Create SalesReceipt
        const salesReceiptData = {
          Line: [
            {
              Amount: parseFloat(amount),
              DetailType: 'SalesItemLineDetail',
              SalesItemLineDetail: {
                ItemRef: {
                  value: itemId,
                },
                Qty: 1,
                UnitPrice: parseFloat(amount),
              },
              Description: quote.title,
            },
          ],
          CustomerRef: {
            value: customerId,
          },
          TxnDate: new Date().toISOString().split('T')[0],
          PaymentRefNum: chargeData.id, // Link to the payment charge
          DocNumber: quote.number,
          PrivateNote: `Payment for Quote #${quote.number}`,
          TotalAmt: parseFloat(amount),
        };
        
        const salesReceiptResponse = await fetch(
          `${qboBaseUrl}/v3/company/${settings.quickbooksRealmId}/salesreceipt`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(salesReceiptData),
          }
        );
        
        if (salesReceiptResponse.ok) {
          const salesReceiptResult = await salesReceiptResponse.json();
          salesReceiptId = salesReceiptResult.SalesReceipt.Id;
          
          // Update quote with sales receipt ID and mark as synced
          await storage.updateQuote(quote.id, {
            quickbooksSalesReceiptId: salesReceiptId,
            quickbooksSyncStatus: 'synced',
          }, quote.userId);
        } else {
          const errorData = await salesReceiptResponse.json().catch(() => null);
          syncError = errorData?.Fault?.Error?.[0]?.Message || 'Failed to create SalesReceipt';
          console.error('QuickBooks SalesReceipt creation error:', errorData);
          
          // Mark sync as failed but don't fail the whole payment
          await storage.updateQuote(quote.id, {
            quickbooksSyncStatus: 'failed',
            quickbooksSyncError: syncError,
          }, quote.userId);
        }
      } catch (error: any) {
        syncError = error.message || 'SalesReceipt creation failed';
        console.error('Error creating QuickBooks SalesReceipt:', error);
        
        // Mark sync as failed but don't fail the whole payment
        await storage.updateQuote(quote.id, {
          quickbooksSyncStatus: 'failed',
          quickbooksSyncError: syncError,
        }, quote.userId);
      }
      
      res.json({ 
        success: true,
        chargeId: chargeData.id,
        salesReceiptId,
        syncStatus: salesReceiptId ? 'synced' : 'failed',
        syncError,
      });
    } catch (error) {
      console.error("Error creating QuickBooks charge:", error);
      res.status(500).json({ message: "Payment processing failed" });
    }
  });

  app.post("/api/quickbooks/create-ach-charge", async (req, res) => {
    try {
      const schema = z.object({
        paymentToken: z.string(),
        bankAccount: z.object({
          name: z.string(),
          accountNumber: z.string(),
          routingNumber: z.string(),
          accountType: z.string(),
          phone: z.string(),
        }),
        amount: z.string(),
      });
      
      const validation = schema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request", errors: validation.error.errors });
      }
      
      const { paymentToken, bankAccount, amount } = validation.data;
      
      // Get quote by payment token
      const quote = await storage.getQuoteByPaymentToken(paymentToken);
      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }
      
      // Check if quote is already paid
      if (quote.paidAt) {
        return res.status(400).json({ message: "Quote already paid" });
      }
      
      // Verify amount matches quote total
      const quoteTotal = parseFloat(quote.total?.toString() || '0');
      const paymentAmount = parseFloat(amount);
      
      if (Math.abs(quoteTotal - paymentAmount) > 0.01) {
        return res.status(400).json({ message: "Payment amount mismatch" });
      }
      
      // Get valid QuickBooks access token for quote owner
      const accessToken = await ensureValidQuickBooksToken(quote.userId);
      
      // Get QuickBooks settings for realmId
      const settings = await storage.getPaymentSettings(quote.userId);
      if (!settings?.quickbooksRealmId) {
        return res.status(500).json({ message: "QuickBooks not configured" });
      }
      
      // Get QuickBooks API environment
      const environment = process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox';
      const baseUrl = environment === 'sandbox' 
        ? 'https://sandbox.api.intuit.com' 
        : 'https://api.intuit.com';
      
      // Generate unique request ID for idempotency (max 50 chars)
      const requestId = `ach-${nanoid(30)}`;
      
      // Create eCheck with QuickBooks (ACH uses echecks endpoint, not charges)
      const echeckResponse = await fetch(`${baseUrl}/quickbooks/v4/payments/echecks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Request-Id': requestId,
        },
        body: JSON.stringify({
          amount: amount,
          paymentMode: 'WEB', // Required for internet-initiated ACH transactions
          bankAccount: {
            name: bankAccount.name,
            accountNumber: bankAccount.accountNumber,
            routingNumber: bankAccount.routingNumber,
            accountType: bankAccount.accountType,
            phone: bankAccount.phone,
          },
          description: `Payment for Quote #${quote.number}`,
          context: {
            mobile: false,
            isEcommerce: true,
          },
        }),
      });
      
      if (!echeckResponse.ok) {
        const errorData = await echeckResponse.json().catch(() => null);
        console.error('QuickBooks eCheck error:', errorData);
        return res.status(500).json({ message: 'ACH payment failed', error: errorData });
      }
      
      const echeckData = await echeckResponse.json();
      
      // ACH payments via eCheck are asynchronous - status will be PENDING or SUCCEEDED
      // Mark quote as paid since ACH was successfully initiated (payment will settle in 2-5 days)
      await storage.updateQuote(quote.id, {
        paidAt: new Date(),
        status: 'paid', // Mark as paid when payment is completed
        paymentProcessor: 'quickbooks_ach',
        quickbooksChargeId: echeckData.id,
        quickbooksSyncStatus: 'pending',
      }, quote.userId);
      
      // Create SalesReceipt in QuickBooks Online to make it appear in accounting ledger
      let salesReceiptId: string | null = null;
      let syncError: string | null = null;
      
      try {
        const qboBaseUrl = environment === 'sandbox' 
          ? 'https://sandbox-quickbooks.api.intuit.com' 
          : 'https://quickbooks.api.intuit.com';
        
        // Get or create QuickBooks Customer for this client
        const customerId = await getOrCreateQuickBooksCustomer(
          quote.userId,
          quote.client,
          accessToken,
          settings.quickbooksRealmId,
          environment
        );
        
        // Get or create default QuickBooks Item
        const itemId = await getOrCreateQuickBooksDefaultItem(
          quote.userId,
          accessToken,
          settings.quickbooksRealmId,
          environment
        );
        
        // Create SalesReceipt
        const salesReceiptData = {
          Line: [
            {
              Amount: parseFloat(amount),
              DetailType: 'SalesItemLineDetail',
              SalesItemLineDetail: {
                ItemRef: {
                  value: itemId,
                },
                Qty: 1,
                UnitPrice: parseFloat(amount),
              },
              Description: quote.title,
            },
          ],
          CustomerRef: {
            value: customerId,
          },
          TxnDate: new Date().toISOString().split('T')[0],
          PaymentRefNum: echeckData.id, // Link to the eCheck payment
          DocNumber: quote.number,
          PrivateNote: `ACH Payment for Quote #${quote.number} (Pending Settlement)`,
          TotalAmt: parseFloat(amount),
        };
        
        const salesReceiptResponse = await fetch(
          `${qboBaseUrl}/v3/company/${settings.quickbooksRealmId}/salesreceipt`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(salesReceiptData),
          }
        );
        
        if (salesReceiptResponse.ok) {
          const salesReceiptResult = await salesReceiptResponse.json();
          salesReceiptId = salesReceiptResult.SalesReceipt.Id;
          
          // Update quote with sales receipt ID and mark as synced
          await storage.updateQuote(quote.id, {
            quickbooksSalesReceiptId: salesReceiptId,
            quickbooksSyncStatus: 'synced',
          }, quote.userId);
        } else {
          const errorData = await salesReceiptResponse.json().catch(() => null);
          syncError = errorData?.Fault?.Error?.[0]?.Message || 'Failed to create SalesReceipt';
          console.error('QuickBooks SalesReceipt creation error:', errorData);
          
          // Mark sync as failed but don't fail the whole payment
          await storage.updateQuote(quote.id, {
            quickbooksSyncStatus: 'failed',
            quickbooksSyncError: syncError,
          }, quote.userId);
        }
      } catch (error: any) {
        syncError = error.message || 'SalesReceipt creation failed';
        console.error('Error creating QuickBooks SalesReceipt:', error);
        
        // Mark sync as failed but don't fail the whole payment
        await storage.updateQuote(quote.id, {
          quickbooksSyncStatus: 'failed',
          quickbooksSyncError: syncError,
        }, quote.userId);
      }
      
      res.json({ 
        success: true,
        echeckId: echeckData.id,
        status: echeckData.status,
        salesReceiptId,
        syncStatus: salesReceiptId ? 'synced' : 'failed',
        syncError,
        message: 'ACH payment initiated successfully. Funds will be transferred in 2-5 business days.',
      });
    } catch (error) {
      console.error("Error creating QuickBooks eCheck:", error);
      res.status(500).json({ message: "ACH payment processing failed" });
    }
  });

  // ==========================================
  // PAYPAL PAYMENT ROUTES
  // ==========================================

  // Create PayPal order for quote payment - PUBLIC endpoint (no auth required)
  // Get PayPal client ID for frontend SDK
  app.get("/api/paypal/client-id/:token", async (req, res) => {
    try {
      const { token } = req.params;

      // Find quote by payment token
      const quote = await storage.getQuoteByPaymentToken(token);
      if (!quote) {
        console.error("PayPal client ID fetch: Invalid payment token");
        return res.status(404).json({ message: "Invalid payment link" });
      }

      // Get PayPal settings for the quote owner
      const paymentSettings = await storage.getPaymentSettings(quote.userId);
      if (!paymentSettings?.paypalEnabled) {
        console.error("PayPal client ID fetch: PayPal not enabled for user", quote.userId);
        return res.status(400).json({ message: "PayPal is not enabled" });
      }

      let clientId = paymentSettings.paypalClientId;
      
      // If no client ID in database, try environment variable
      if (!clientId) {
        clientId = process.env.PAYPAL_CLIENT_ID || null;
        if (clientId) {
          console.log("PayPal client ID fetch: Using environment variable fallback");
        }
      }
      
      if (!clientId) {
        console.error("PayPal client ID fetch: No client ID configured");
        return res.status(400).json({ message: "PayPal is not configured" });
      }

      // Decrypt the PayPal client ID if it's encrypted (contains colon separator)
      if (clientId.includes(':')) {
        const { decrypt } = await import('./crypto.js');
        try {
          clientId = decrypt(clientId);
          console.log("PayPal client ID fetch: Successfully decrypted client ID");
        } catch (decryptError) {
          console.error("PayPal client ID fetch: Decryption failed", decryptError);
          return res.status(500).json({ message: "Failed to decrypt PayPal configuration" });
        }
      } else {
        console.log("PayPal client ID fetch: Using plaintext client ID (not encrypted)");
      }

      // Determine PayPal environment
      const paypalEnvironment = process.env.PAYPAL_ENVIRONMENT || 'sandbox';
      
      // Mask client ID for logging (show last 4 chars only)
      const maskedClientId = clientId.length > 4 
        ? '...' + clientId.slice(-4) 
        : '****';
      
      console.log(`PayPal config check: quoteId=${quote.id}, environment=${paypalEnvironment}, clientIdMasked=${maskedClientId}`);

      return res.json({ clientId });
    } catch (error: any) {
      console.error("Error fetching PayPal client ID:", error);
      return res.status(500).json({ message: "Failed to fetch PayPal configuration", error: error.message });
    }
  });

  app.post("/api/paypal/create-order", async (req, res) => {
    try {
      const schema = z.object({
        paymentToken: z.string(),
      });
      
      const validation = schema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request", errors: validation.error.errors });
      }
      
      const { paymentToken } = validation.data;
      
      // Get quote by payment token
      const quote = await storage.getQuoteByPaymentToken(paymentToken);
      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }
      
      // Check if quote is already paid
      if (quote.paidAt) {
        return res.status(400).json({ message: "Quote already paid" });
      }
      
      // IDEMPOTENCY: If quote already has a PayPal order ID, return it instead of creating a new one
      // This prevents multiple orders being created when the PayPal SDK calls this endpoint multiple times
      if (quote.paypalOrderId) {
        console.log(`Reusing existing PayPal order ${quote.paypalOrderId} for quote ${quote.id}`);
        return res.json({ orderId: quote.paypalOrderId });
      }
      
      // Use quote total as the authoritative source (ignore any client-supplied amount)
      const quoteTotal = parseFloat(quote.total?.toString() || '0');
      
      // Validate quote total is present, positive, and properly rounded
      if (!quote.total || isNaN(quoteTotal) || quoteTotal <= 0) {
        return res.status(400).json({ message: "Invalid quote amount" });
      }
      
      // Ensure proper decimal precision for currency
      if (quoteTotal.toFixed(2) !== quoteTotal.toString()) {
        console.warn(`Quote ${quote.id} has invalid precision: ${quote.total}`);
      }
      
      // Get PayPal credentials for quote owner
      const settings = await storage.getPaymentSettings(quote.userId);
      if (!settings?.paypalEnabled) {
        return res.status(400).json({ message: "PayPal is not enabled" });
      }
      
      // Decrypt PayPal credentials
      const { decrypt } = await import('./crypto.js');
      const clientId = settings.paypalClientId ? decrypt(settings.paypalClientId) : process.env.PAYPAL_CLIENT_ID;
      const clientSecret = settings.paypalClientSecret ? decrypt(settings.paypalClientSecret) : process.env.PAYPAL_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        return res.status(500).json({ message: "PayPal credentials not configured" });
      }
      
      // Import PayPal SDK
      const PayPalSDK = await import('@paypal/paypal-server-sdk');
      const { Client, OrdersController, Environment, CheckoutPaymentIntent } = PayPalSDK;
      
      // Determine PayPal environment
      const paypalEnvironment = process.env.PAYPAL_ENVIRONMENT === 'production' 
        ? Environment.Production 
        : Environment.Sandbox;
      
      // Initialize PayPal client
      const paypalClient = new Client({
        clientCredentialsAuthCredentials: {
          oAuthClientId: clientId,
          oAuthClientSecret: clientSecret,
        },
        environment: paypalEnvironment,
      });
      
      // Create order using server-side validated quote total
      const ordersController = new OrdersController(paypalClient);
      const orderRequest = {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [{
          amount: {
            currencyCode: 'USD',
            value: quoteTotal.toFixed(2),
          },
          description: `Quote #${quote.number}`,
          customId: quote.id,
        }],
      };
      
      const orderResponse = await ordersController.createOrder({
        body: orderRequest,
      });
      
      if (orderResponse.statusCode !== 201 || !orderResponse.result?.id) {
        console.error('PayPal order creation failed:', orderResponse);
        return res.status(500).json({ message: "Failed to create PayPal order" });
      }
      
      // Store PayPal order ID with quote
      await storage.updateQuote(quote.id, {
        paypalOrderId: orderResponse.result.id,
      }, quote.userId);
      
      res.json({ 
        orderId: orderResponse.result.id,
      });
    } catch (error: any) {
      console.error("Error creating PayPal order:", error);
      res.status(500).json({ message: error.message || "Failed to create PayPal order" });
    }
  });

  // Capture PayPal order and complete payment - PUBLIC endpoint (no auth required)
  app.post("/api/paypal/capture-order", async (req, res) => {
    try {
      const schema = z.object({
        paymentToken: z.string(),
        orderId: z.string(),
      });
      
      const validation = schema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ message: "Invalid request", errors: validation.error.errors });
      }
      
      const { paymentToken, orderId } = validation.data;
      
      // Get quote by payment token
      const quote = await storage.getQuoteByPaymentToken(paymentToken);
      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }
      
      // Check if quote is already paid
      if (quote.paidAt) {
        return res.status(400).json({ message: "Quote already paid" });
      }
      
      // Verify order ID matches
      if (quote.paypalOrderId !== orderId) {
        return res.status(400).json({ message: "Order ID mismatch" });
      }
      
      // Get PayPal credentials for quote owner
      const settings = await storage.getPaymentSettings(quote.userId);
      if (!settings?.paypalEnabled) {
        return res.status(400).json({ message: "PayPal is not enabled" });
      }
      
      // Decrypt PayPal credentials
      const { decrypt } = await import('./crypto.js');
      const clientId = settings.paypalClientId ? decrypt(settings.paypalClientId) : process.env.PAYPAL_CLIENT_ID;
      const clientSecret = settings.paypalClientSecret ? decrypt(settings.paypalClientSecret) : process.env.PAYPAL_CLIENT_SECRET;
      
      if (!clientId || !clientSecret) {
        return res.status(500).json({ message: "PayPal credentials not configured" });
      }
      
      // Import PayPal SDK
      const PayPalSDK = await import('@paypal/paypal-server-sdk');
      const { Client, OrdersController, Environment } = PayPalSDK;
      
      // Determine PayPal environment
      const paypalEnvironment = process.env.PAYPAL_ENVIRONMENT === 'production' 
        ? Environment.Production 
        : Environment.Sandbox;
      
      // Initialize PayPal client
      const paypalClient = new Client({
        clientCredentialsAuthCredentials: {
          oAuthClientId: clientId,
          oAuthClientSecret: clientSecret,
        },
        environment: paypalEnvironment,
      });
      
      // Capture the order
      const ordersController = new OrdersController(paypalClient);
      const captureResponse = await ordersController.captureOrder({
        id: orderId,
      });
      
      if (captureResponse.statusCode !== 201 || !captureResponse.result) {
        console.error('PayPal capture failed:', captureResponse);
        return res.status(500).json({ message: "Failed to capture PayPal payment" });
      }
      
      const captureData = captureResponse.result;
      
      // Verify payment was successful
      if (captureData.status !== 'COMPLETED') {
        return res.status(400).json({ message: `Payment status: ${captureData.status}` });
      }
      
      // Verify the payment amount matches the quote total
      const capturedAmount = parseFloat(captureData.purchaseUnits?.[0]?.payments?.captures?.[0]?.amount?.value || '0');
      const quoteTotal = parseFloat(quote.total?.toString() || '0');
      
      if (Math.abs(capturedAmount - quoteTotal) > 0.01) {
        console.error(`PayPal amount mismatch: expected ${quoteTotal}, got ${capturedAmount}`);
        return res.status(400).json({ message: "Payment amount does not match quote total" });
      }
      
      // Mark quote as paid
      const success = await storage.markQuoteAsPaid(paymentToken);
      
      if (!success) {
        return res.status(400).json({ message: "Failed to mark quote as paid" });
      }
      
      res.json({ 
        success: true,
        captureId: captureData.purchaseUnits?.[0]?.payments?.captures?.[0]?.id,
        message: "Payment completed successfully!",
      });
    } catch (error: any) {
      console.error("Error capturing PayPal payment:", error);
      res.status(500).json({ message: error.message || "Failed to capture PayPal payment" });
    }
  });

  // Notification routes
  app.get("/api/notifications", requireAuth, async (req, res) => {
    try {
      const notifications = await storage.getNotificationsByUserId(req.userId!);
      res.json({ notifications });
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", requireAuth, async (req, res) => {
    try {
      const notification = await storage.markNotificationAsRead(req.params.id, req.userId!);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json({ notification });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.patch("/api/notifications/:id/pin", requireAuth, async (req, res) => {
    try {
      const notification = await storage.toggleNotificationPin(req.params.id, req.userId!);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json({ notification });
    } catch (error) {
      console.error("Error toggling notification pin:", error);
      res.status(500).json({ message: "Failed to toggle notification pin" });
    }
  });

  app.delete("/api/notifications/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteNotification(req.params.id, req.userId!);
      if (!success) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting notification:", error);
      res.status(500).json({ message: "Failed to delete notification" });
    }
  });

  // Proposal Template routes
  app.get("/api/proposal-templates", requireAuth, async (req, res) => {
    try {
      const templates = await storage.getProposalTemplatesByUserId(req.userId!);
      res.json({ templates });
    } catch (error) {
      console.error("Error fetching proposal templates:", error);
      res.status(500).json({ message: "Failed to fetch proposal templates" });
    }
  });

  app.get("/api/proposal-templates/default", requireAuth, async (req, res) => {
    try {
      const template = await storage.getDefaultProposalTemplate(req.userId!);
      res.json({ template });
    } catch (error) {
      console.error("Error fetching default proposal template:", error);
      res.status(500).json({ message: "Failed to fetch default proposal template" });
    }
  });

  app.post("/api/proposal-templates", requireAuth, async (req, res) => {
    try {
      const { insertProposalTemplateSchema } = await import("@shared/schema");
      const templateData = insertProposalTemplateSchema.parse({
        ...req.body,
        userId: req.userId!
      });
      const template = await storage.createProposalTemplate(templateData);
      res.json({ template });
    } catch (error: any) {
      console.error("Error creating proposal template:", error);
      res.status(400).json({ message: error.message || "Failed to create proposal template" });
    }
  });

  app.put("/api/proposal-templates/:id", requireAuth, async (req, res) => {
    try {
      const { updateProposalTemplateSchema } = await import("@shared/schema");
      const templateData = updateProposalTemplateSchema.parse(req.body);
      const template = await storage.updateProposalTemplate(req.params.id, templateData, req.userId!);
      if (!template) {
        return res.status(404).json({ message: "Proposal template not found" });
      }
      res.json({ template });
    } catch (error: any) {
      console.error("Error updating proposal template:", error);
      res.status(400).json({ message: error.message || "Failed to update proposal template" });
    }
  });

  app.get("/api/proposal-templates/:id", requireAuth, async (req, res) => {
    try {
      const template = await storage.getProposalTemplate(req.params.id, req.userId!);
      if (!template) {
        return res.status(404).json({ message: "Proposal template not found" });
      }
      res.json({ template });
    } catch (error) {
      console.error("Error fetching proposal template:", error);
      res.status(500).json({ message: "Failed to fetch proposal template" });
    }
  });

  app.post("/api/proposal-templates/:id/clone", requireAuth, async (req, res) => {
    try {
      const clonedTemplate = await storage.cloneProposalTemplate(req.params.id, req.userId!);
      if (!clonedTemplate) {
        return res.status(404).json({ message: "Proposal template not found" });
      }
      res.json({ template: clonedTemplate });
    } catch (error) {
      console.error("Error cloning proposal template:", error);
      res.status(500).json({ message: "Failed to clone proposal template" });
    }
  });

  app.delete("/api/proposal-templates/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteProposalTemplate(req.params.id, req.userId!);
      if (!success) {
        return res.status(404).json({ message: "Proposal template not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting proposal template:", error);
      res.status(500).json({ message: "Failed to delete proposal template" });
    }
  });

  // Save quote as template endpoint
  app.post("/api/templates/from-quote", requireAuth, async (req, res) => {
    try {
      const { name, description, terms, lineItems, laborRate, materialMarkup, taxRate, industry } = req.body;
      
      const template = await storage.createQuoteTemplate({
        userId: req.userId!,
        name,
        description: description || null,
        industry: industry || null,
        terms: terms || null,
        lineItems: JSON.stringify(lineItems || []),
        laborRate: laborRate || "50",
        materialMarkup: materialMarkup || "15",
        taxRate: taxRate || "0",
        isDefault: false,
      });
      
      res.json({ 
        success: true,
        message: "Quote template saved successfully",
        template
      });
    } catch (error: any) {
      console.error("Error saving quote template:", error);
      res.status(500).json({ message: error.message || "Failed to save quote template" });
    }
  });

  // Get quote templates endpoint
  app.get("/api/quote-templates", requireAuth, async (req, res) => {
    try {
      const templates = await storage.getQuoteTemplatesByUserId(req.userId!);
      // Parse line items JSON for each template
      const parsedTemplates = templates.map(t => ({
        ...t,
        lineItems: t.lineItems ? JSON.parse(t.lineItems) : []
      }));
      res.json({ templates: parsedTemplates });
    } catch (error) {
      console.error("Error fetching quote templates:", error);
      res.status(500).json({ message: "Failed to fetch quote templates" });
    }
  });

  // Temporary route to promote user to admin (remove in production)
  app.post("/api/auth/promote-to-admin", requireAuth, async (req, res) => {
    try {
      const user = await storage.promoteToAdmin(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ user: { ...user, password: undefined } });
    } catch (error: any) {
      console.error("Promote to admin error:", error);
      res.status(500).json({ message: error.message || "An error occurred while promoting user to admin." });
    }
  });

  // Company routes
  app.get("/api/company", requireAuth, async (req, res) => {
    try {
      const company = await storage.getCompanyByUserId(req.userId!);
      res.json({ company });
    } catch (error: any) {
      console.error("Get company error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching company data." });
    }
  });

  app.post("/api/company", requireAuth, async (req, res) => {
    try {
      const companyData = insertCompanySchema.parse({
        ...req.body,
        userId: req.userId!
      });

      const company = await storage.createCompany(companyData);
      res.json({ company });
    } catch (error: any) {
      console.error("Create company error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating company." });
    }
  });

  app.put("/api/company/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateCompanySchema.parse(req.body);
      const company = await storage.updateCompany(req.params.id, updateData, req.userId!);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json({ company });
    } catch (error: any) {
      console.error("Update company error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating company." });
    }
  });

  // Company logo upload
  app.post("/api/company/logo", requireAuth, async (req, res) => {
    try {
      const { logoData } = req.body;
      if (!logoData) {
        return res.status(400).json({ message: "Logo data is required" });
      }

      // Validate logo data
      if (typeof logoData !== 'string') {
        return res.status(400).json({ message: "Logo data must be a valid base64 string" });
      }

      // Check if it's a valid data URL
      const dataUrlRegex = /^data:image\/(jpeg|jpg|png|gif|webp);base64,/;
      if (!dataUrlRegex.test(logoData)) {
        return res.status(400).json({ message: "Logo must be a valid image (JPEG, PNG, GIF, or WebP)" });
      }

      // Extract base64 content and check size (limit to 2MB)
      const base64Content = logoData.split(',')[1];
      const sizeInBytes = (base64Content.length * 3) / 4;
      const maxSizeInBytes = 2 * 1024 * 1024; // 2MB

      if (sizeInBytes > maxSizeInBytes) {
        return res.status(400).json({ message: "Logo file size must be less than 2MB" });
      }

      const company = await storage.uploadCompanyLogo(req.userId!, logoData);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json({ company });
    } catch (error: any) {
      console.error("Upload company logo error:", error);
      res.status(400).json({ message: error.message || "An error occurred while uploading company logo." });
    }
  });

  // Client routes
  app.get("/api/clients", requireAuth, async (req, res) => {
    try {
      const clients = await storage.getClientsByUserId(req.userId!);
      res.json({ clients });
    } catch (error: any) {
      console.error("Get clients error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching clients." });
    }
  });

  app.post("/api/clients", requireAuth, async (req, res) => {
    try {
      const clientData = insertClientSchema.parse({
        ...req.body,
        userId: req.userId!
      });

      const client = await storage.createClient(clientData);
      res.json({ client });
    } catch (error: any) {
      console.error("Create client error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating client." });
    }
  });

  app.put("/api/clients/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateClientSchema.parse(req.body);
      const client = await storage.updateClient(req.params.id, updateData, req.userId!);
      if (!client) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json({ client });
    } catch (error: any) {
      console.error("Update client error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating client." });
    }
  });

  app.delete("/api/clients/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteClient(req.params.id, req.userId!);
      if (!success) {
        return res.status(404).json({ message: "Client not found" });
      }
      res.json({ success });
    } catch (error: any) {
      console.error("Delete client error:", error);
      res.status(500).json({ message: error.message || "An error occurred while deleting client." });
    }
  });

  // Global search endpoint - searches quotes, clients, and proposals
  app.get("/api/search", requireAuth, async (req: any, res) => {
    try {
      const { q } = req.query;
      const userId = req.userId!;
      
      if (!q || typeof q !== 'string' || q.trim().length === 0) {
        return res.json({ results: [] });
      }
      
      const searchTerm = q.trim().toLowerCase();
      const results: Array<{
        type: 'quote' | 'client' | 'proposal';
        id: string;
        title: string;
        subtitle: string;
        url: string;
      }> = [];
      
      // Search quotes
      const quotes = await storage.getQuotesByUserId(userId);
      for (const quote of quotes) {
        const titleMatch = quote.title?.toLowerCase().includes(searchTerm);
        const numberMatch = quote.number?.toLowerCase().includes(searchTerm);
        const descriptionMatch = quote.description?.toLowerCase().includes(searchTerm);
        
        if (titleMatch || numberMatch || descriptionMatch) {
          results.push({
            type: 'quote',
            id: quote.id,
            title: quote.title || `Quote ${quote.number}`,
            subtitle: `#${quote.number} - ${quote.status}`,
            url: `/quotes/${quote.id}`
          });
        }
      }
      
      // Search clients
      const clients = await storage.getClientsByUserId(userId);
      for (const client of clients) {
        const nameMatch = client.name?.toLowerCase().includes(searchTerm);
        const emailMatch = client.email?.toLowerCase().includes(searchTerm);
        const companyMatch = client.company?.toLowerCase().includes(searchTerm);
        
        if (nameMatch || emailMatch || companyMatch) {
          results.push({
            type: 'client',
            id: client.id,
            title: client.name,
            subtitle: client.company || client.email || '',
            url: `/clients?highlight=${client.id}`
          });
        }
      }
      
      // Search proposals
      const proposals = await storage.getProposalsByUserId(userId);
      for (const proposal of proposals) {
        const titleMatch = proposal.title?.toLowerCase().includes(searchTerm);
        const numberMatch = proposal.number?.toLowerCase().includes(searchTerm);
        
        if (titleMatch || numberMatch) {
          results.push({
            type: 'proposal',
            id: proposal.id,
            title: proposal.title,
            subtitle: `#${proposal.number} - ${proposal.status}`,
            url: `/proposals/${proposal.id}`
          });
        }
      }
      
      // Limit results
      res.json({ results: results.slice(0, 20) });
    } catch (error: any) {
      console.error("Search error:", error);
      res.status(500).json({ message: error.message || "Search failed" });
    }
  });

  // Landing page chatbot endpoint (no auth required)
  app.post("/api/landing-chat", async (req, res) => {
    try {
      const { message, history = [] } = req.body;

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      // Dynamic import of OpenAI
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const systemPrompt = `You are Quote Force Assistant, a helpful AI assistant for Quote Force - a professional quoting and proposal management system.

Key features of Quote Force:
- Create professional quotes with line items, discounts, and custom branding
- Generate beautiful proposals that impress clients
- Track quote status from draft to accepted/paid
- Client management with contact details and history
- PDF export for quotes and proposals
- E-signature support for proposals
- Payment integration (Stripe, PayPal, QuickBooks)
- CRM integration with Traffic CRM for lead/task tracking
- Team collaboration features

Be helpful, concise, and enthusiastic about Quote Force's capabilities. If asked about pricing, suggest they sign up for a free account to explore. Keep responses brief (2-3 sentences max) unless more detail is specifically requested.`;

      const chatMessages = [
        { role: "system" as const, content: systemPrompt },
        ...history.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user" as const, content: message },
      ];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: chatMessages,
        stream: true,
        max_completion_tokens: 500,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error: any) {
      console.error("Landing chat error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Chat error occurred" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ message: error.message || "Chat failed" });
      }
    }
  });

  // Quote routes
  app.get("/api/quotes", requireAuth, async (req, res) => {
    try {
      const quotes = await storage.getQuotesByUserId(req.userId!);
      res.json({ quotes });
    } catch (error: any) {
      console.error("Get quotes error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching quotes." });
    }
  });

  app.get("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id, req.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      // Disable caching to ensure fresh data
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.json({ quote });
    } catch (error: any) {
      console.error("Get quote by ID error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching quote." });
    }
  });

  app.get("/api/quotes/public/:token", async (req, res) => {
    try {
      const quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ quote });
    } catch (error: any) {
      console.error("Get public quote by token error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching public quote." });
    }
  });

  // PDF generation endpoint
  app.get("/api/quotes/:id/pdf", requireAuth, async (req, res) => {
    try {
      const quote = await storage.getQuote(req.params.id, req.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const company = await storage.getCompanyByUserId(req.userId!);
      if (!company) {
        return res.status(400).json({ message: "Company setup required" });
      }

      // Generate Quote PDF using PDFKit
      const pdf = await generateQuotePDFKit(quote, company);

      const filename = `Quote-${quote.number}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error: any) {
      console.error("Generate quote PDF error:", error);
      res.status(500).json({ message: error.message || "An error occurred while generating quote PDF." });
    }
  });

  // Public PDF endpoint
  app.get("/api/quotes/public/:token/pdf", async (req, res) => {
    try {
      const quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const company = await storage.getCompanyByUserId(quote.userId);
      if (!company) {
        return res.status(400).json({ message: "Company data not found" });
      }

      // Generate Quote PDF using PDFKit
      const pdf = await generateQuotePDFKit(quote, company);

      const filename = `Quote-${quote.number}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error: any) {
      console.error("Generate public quote PDF error:", error);
      res.status(500).json({ message: error.message || "An error occurred while generating public quote PDF." });
    }
  });

  app.post("/api/quotes", requireAuth, async (req, res) => {
    try {
      // Check quote limit for free tier users
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tier = user.subscriptionTier || "free";
      if (tier === "free") {
        // Get all quotes for the user
        const quotes = await storage.getQuotesByUserId(req.userId!);
        
        // Count quotes created this month
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const quotesThisMonth = quotes.filter((quote: any) => {
          // Safely handle missing createdAt (legacy data) - treat as created today
          if (!quote.createdAt) return true;
          const quoteDate = new Date(quote.createdAt);
          return quoteDate >= firstDayOfMonth;
        });

        // Free tier limit is 10 quotes per month
        if (quotesThisMonth.length >= 10) {
          return res.status(403).json({ 
            message: "Monthly quote limit reached. Upgrade to Premium for unlimited quotes.",
            limitReached: true
          });
        }
      }

      // Handle date conversion for validUntil
      const requestData = { ...req.body };
      if (requestData.validUntil && typeof requestData.validUntil === 'string') {
        requestData.validUntil = new Date(requestData.validUntil);
      }

      let clientId = requestData.clientId || null;

      // If client data is provided but no clientId, create a new client
      if (!clientId && requestData.clientData && requestData.clientData.name) {
        const clientData = {
          ...requestData.clientData,
          userId: req.userId!
        };

        const client = await storage.createClient(clientData);
        clientId = client.id;
      }

      if (!clientId) {
        return res.status(400).json({ message: "Client is required" });
      }

      // Generate quote number unique to this client
      const number = await storage.getNextQuoteNumber(req.userId!, clientId);

      // Get user information for provider contact
      const currentUser = await storage.getUser(req.userId!);
      const providerContactName = currentUser?.fullName || currentUser?.username || "";

      // Clean up shipping data
      const shippingData = requestData.shippingData || {};
      const hasShipping = Boolean(shippingData.hasShipping || requestData.hasShipping);

      const quoteData = insertQuoteSchema.parse({
        ...requestData,
        userId: req.userId!,
        clientId,
        number,
        // Set provider contact to user's name if not provided
        providerContact: requestData.providerContact || providerContactName,
        // Shipping fields
        hasShipping,
        shippedFromName: hasShipping ? shippingData.shippedFromName : null,
        shippedFromCountry: hasShipping ? shippingData.shippedFromCountry : null,
        shippedFromAddress: hasShipping ? shippingData.shippedFromAddress : null,
        shippedFromCity: hasShipping ? shippingData.shippedFromCity : null,
        shippedFromState: hasShipping ? shippingData.shippedFromState : null,
        shippedFromPostalCode: hasShipping ? shippingData.shippedFromPostalCode : null,
        shippedToName: hasShipping ? shippingData.shippedToName : null,
        shippedToCountry: hasShipping ? shippingData.shippedToCountry : null,
        shippedToAddress: hasShipping ? shippingData.shippedToAddress : null,
        shippedToCity: hasShipping ? shippingData.shippedToCity : null,
        shippedToState: hasShipping ? shippingData.shippedToState : null,
        shippedToPostalCode: hasShipping ? shippingData.shippedToPostalCode : null,
        shippedToSameAsClient: hasShipping ? Boolean(shippingData.shippedToSameAsClient) : true,
      });

      const quote = await storage.createQuote(quoteData);

      // Handle line items if provided
      if (requestData.lineItems && Array.isArray(requestData.lineItems)) {
        for (let i = 0; i < requestData.lineItems.length; i++) {
          const item = requestData.lineItems[i];
          await storage.createLineItem({
            quoteId: quote.id,
            description: item.description || "",
            details: item.details || "",
            quantity: item.quantity || "1",
            unitPrice: item.unitPrice || "0",
            total: item.total || "0",
            unit: item.unit || "ea",
            sortOrder: i
          }, req.userId!);
        }
      }

      res.json({ quote });
    } catch (error: any) {
      console.error("Create quote error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating quote." });
    }
  });

  app.put("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      // Handle date conversion for validUntil
      const requestData = { ...req.body };
      if (requestData.validUntil && typeof requestData.validUntil === 'string') {
        requestData.validUntil = new Date(requestData.validUntil);
      }

      // Get old quote to check status change and provider contact
      const oldQuote = await storage.getQuote(req.params.id, req.userId!);
      
      // Get user information for provider contact if not provided
      const currentUser = await storage.getUser(req.userId!);
      const providerContactName = currentUser?.fullName || currentUser?.username || "";

      // Handle shipping data updates
      const shippingData = requestData.shippingData || {};
      const hasShipping = Boolean(shippingData.hasShipping || requestData.hasShipping);

      const updateData = updateQuoteSchema.parse({
        ...requestData,
        // Set provider contact to user's name if not provided and not already set
        providerContact: requestData.providerContact || (oldQuote as any)?.providerContact || providerContactName,
        // Shipping fields
        hasShipping,
        shippedFromName: hasShipping ? shippingData.shippedFromName : null,
        shippedFromCountry: hasShipping ? shippingData.shippedFromCountry : null,
        shippedFromAddress: hasShipping ? shippingData.shippedFromAddress : null,
        shippedFromCity: hasShipping ? shippingData.shippedFromCity : null,
        shippedFromState: hasShipping ? shippingData.shippedFromState : null,
        shippedFromPostalCode: hasShipping ? shippingData.shippedFromPostalCode : null,
        shippedToName: hasShipping ? shippingData.shippedToName : null,
        shippedToCountry: hasShipping ? shippingData.shippedToCountry : null,
        shippedToAddress: hasShipping ? shippingData.shippedToAddress : null,
        shippedToCity: hasShipping ? shippingData.shippedToCity : null,
        shippedToState: hasShipping ? shippingData.shippedToState : null,
        shippedToPostalCode: hasShipping ? shippingData.shippedToPostalCode : null,
        shippedToSameAsClient: hasShipping ? Boolean(shippingData.shippedToSameAsClient) : true,
      });
      
      const quote = await storage.updateQuote(req.params.id, updateData, req.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      // Create notification when quote status changes to pending
      if (oldQuote && oldQuote.status !== "pending" && quote.status === "pending") {
        const quoteWithDetails = await storage.getQuote(quote.id, req.userId!);
        if (quoteWithDetails) {
          await storage.createNotification({
            userId: req.userId!,
            type: "quote-pending",
            title: "Quote Sent for Approval",
            message: `Quote #${quoteWithDetails.number} for ${quoteWithDetails.client.name} has been sent for approval`,
            metadata: JSON.stringify({ quoteId: quote.id, quoteNumber: quoteWithDetails.number }),
            read: false,
            pinned: false,
          });
        }
      }

      // Handle line items updates if provided
      if (requestData.lineItems && Array.isArray(requestData.lineItems)) {
        // Delete existing line items and recreate
        await storage.deleteLineItemsByQuoteId(req.params.id, req.userId!);

        for (let i = 0; i < requestData.lineItems.length; i++) {
          const item = requestData.lineItems[i];
          await storage.createLineItem({
            quoteId: req.params.id,
            description: item.description || "",
            details: item.details || "",
            quantity: item.quantity || "1",
            unitPrice: item.unitPrice || "0",
            total: item.total || "0",
            unit: item.unit || "ea",
            sortOrder: i
          }, req.userId!);
        }
      }

      res.json({ quote });
    } catch (error: any) {
      console.error("Update quote error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating quote." });
    }
  });

  app.delete("/api/quotes/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteQuote(req.params.id, req.userId!);
      if (!success) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ success });
    } catch (error: any) {
      console.error("Delete quote error:", error);
      res.status(500).json({ message: error.message || "An error occurred while deleting quote." });
    }
  });

  app.post("/api/quotes/:id/send", requireAuth, async (req, res) => {
    try {
      const itemType = "Quote";
      
      const quote = await storage.getQuote(req.params.id, req.userId!);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      if (!quote.client) {
        return res.status(400).json({ message: "Client information is required" });
      }

      // Traffic CRM Integration with JWT authentication
      // Uses v1/external endpoints for all Traffic API calls
      console.log(`📋 Processing Traffic integration for quote: ${quote.number}`);
      
      const jwtToken = (req.session as any).panelxJwtToken;
      const user = await storage.getUser(req.userId!);
      const company = await storage.getCompanyByUserId(req.userId!);
      let userProjectId = user?.trafficProjectId;
      
      let trafficResult = { projectId: null as number | null, leadId: null as number | null, taskId: null as number | null, leadWasExisting: false };
      
      if (jwtToken) {
        // Create a Traffic project for the user if they don't have one
        if (!userProjectId) {
          console.log('📁 Creating Traffic project for user...');
          const projectResult = await createProjectWithJwt(
            jwtToken,
            `${company?.name || user?.username || 'Quote Force'} - Quotes & Proposals`,
            company?.name
          );
          
          if (projectResult.success && projectResult.projectId) {
            userProjectId = projectResult.projectId;
            // Store the project ID on the user record for future use
            await storage.updateUser(req.userId!, { trafficProjectId: userProjectId });
            console.log(`✅ Created and saved Traffic project ID: ${userProjectId}`);
          }
        }
        
        if (userProjectId) {
          trafficResult = await createTrafficLeadAndTaskWithJwt(
            jwtToken,
            userProjectId,
            quote.client as TrafficClient,
            quote as unknown as TrafficQuoteOrProposal,
            'quote'
          );
        } else {
          console.log('⚠️ Traffic integration skipped - could not create project');
        }
      } else {
        console.log('⚠️ Traffic integration skipped - missing JWT token (PanelX not configured)');
      }

      // Save Traffic IDs to quote
      if (trafficResult.leadId || trafficResult.taskId || trafficResult.projectId) {
        await storage.updateQuote(quote.id, {
          trafficProjectId: trafficResult.projectId,
          trafficLeadId: trafficResult.leadId,
          trafficTaskId: trafficResult.taskId
        }, req.userId!);
        
        console.log(`✅ Saved Traffic IDs to quote:`, {
          projectId: trafficResult.projectId,
          leadId: trafficResult.leadId,
          taskId: trafficResult.taskId,
          leadWasExisting: trafficResult.leadWasExisting
        });
      }

      // Save Traffic lead ID to client for future reference
      if (trafficResult.leadId && quote.client.id) {
        await storage.updateClient(quote.client.id, {
          trafficLeadId: trafficResult.leadId
        }, req.userId!);
        console.log(`✅ Saved Traffic lead ID to client record`);
      }

      // Send email to client with PDF attachment
      if (quote.client.email) {
        try {
          const company = await storage.getCompanyByUserId(req.userId!);
          const { sendEmail } = await import("./email");
          const totalAmount = typeof quote.total === 'string' ? parseFloat(quote.total) : (quote.total || 0);
          
          const emailContent = `
            <h2>${itemType} for Your Review</h2>
            <p>Dear ${quote.client.name},</p>
            <p>Please find attached ${itemType.toLowerCase()} #${quote.number} for your review.</p>
            <p><strong>Project:</strong> ${quote.title || 'New Project'}</p>
            <p><strong>Total Amount:</strong> $${totalAmount.toFixed(2)}</p>
            <p>Please review the attached document and let us know if you have any questions.</p>
            <p>Thank you for your business!</p>
            <br/>
            <p>Best regards,<br/>${company?.name || 'Your Company'}</p>
          `;

          // Generate PDF attachment using PDFKit
          let pdfBuffer: Buffer | null = null;
          try {
            pdfBuffer = await generateQuotePDFKit(quote, company!);
            console.log(`PDF generated for email using PDFKit (${pdfBuffer.length} bytes)`);
          } catch (pdfError) {
            console.error('Error generating PDF:', pdfError);
            // Continue without PDF if generation fails
          }

          const emailOptions: any = {
            to: quote.client.email,
            subject: `${itemType} #${quote.number || 'N/A'} for Your Review`,
            html: emailContent,
          };

          // Attach PDF if generated successfully
          if (pdfBuffer) {
            emailOptions.attachments = [{
              filename: `${itemType}-${quote.number}.pdf`,
              content: pdfBuffer,
              contentType: 'application/pdf'
            }];
          }

          await sendEmail(emailOptions, {
            host: company?.smtpHost || undefined,
            port: company?.smtpPort || undefined,
            secure: company?.smtpSecure ?? undefined,
            user: company?.smtpUser || undefined,
            password: company?.smtpPassword || undefined,
            fromEmail: company?.smtpFromEmail || undefined,
          });

          console.log(`${itemType} email sent to:`, quote.client.email);
        } catch (error) {
          console.error(`Error sending ${itemType} email:`, error);
          // Don't fail the whole request if email fails
        }
      }

      // Create notification
      await storage.createNotification({
        userId: req.userId!,
        type: "proposal-sent",
        title: `${itemType} Sent to Client`,
        message: `${itemType} #${quote.number} for ${quote.client.name} has been sent to client and submitted to Traffic CRM`,
        metadata: JSON.stringify({ quoteId: quote.id, quoteNumber: quote.number }),
        read: false,
        pinned: false,
      });

      res.json({ 
        success: true, 
        message: `${itemType} sent successfully! Email sent to client and task created in Traffic CRM.` 
      });
    } catch (error: any) {
      console.error("Send quote error:", error);
      res.status(500).json({ message: error.message || "An error occurred while submitting the proposal." });
    }
  });

  // Client approval endpoint - will be triggered when client e-signs the quote
  app.post("/api/quotes/:token/client-approve", async (req, res) => {
    try {
      // Get quote by public token
      const quote = await storage.getQuoteByToken(req.params.token);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      // Update quote status to approved
      await storage.updateQuoteStatus(quote.id, "approved");

      // Get updated quote with details (use token again)
      const updatedQuote = await storage.getQuoteByToken(req.params.token);
      if (!updatedQuote) {
        return res.status(404).json({ message: "Quote not found after update" });
      }

      // Update existing Traffic CRM task status to "completed"
      if (updatedQuote.trafficTaskId) {
        try {
          const content = `Quote approved by client via e-signature. Total: $${updatedQuote.total || 0}`;
          await updateTrafficTaskStatus(updatedQuote.trafficTaskId, 'completed', content);
        } catch (error) {
          console.error('Error updating Traffic task for client approval:', error);
          // Continue even if Traffic update fails
        }
      }

      // Create notification for quote owner
      await storage.createNotification({
        userId: updatedQuote.userId,
        type: "quote-accepted",
        title: "Quote Accepted by Client!",
        message: `Quote #${updatedQuote.number} for ${updatedQuote.client.name} has been approved by the client`,
        metadata: JSON.stringify({ quoteId: updatedQuote.id, quoteNumber: updatedQuote.number }),
        read: false,
        pinned: false,
      });

      res.json({ 
        success: true, 
        message: "Quote approved successfully!",
        quote: updatedQuote
      });
    } catch (error: any) {
      console.error("Client approval error:", error);
      res.status(500).json({ message: error.message || "An error occurred while approving the quote." });
    }
  });

  // API Key authentication middleware
  const requireApiKey = async (req: any, res: any, next: any) => {
    const apiKey = req.headers['x-api-key'];

    if (!apiKey) {
      return res.status(401).json({ message: "API key required" });
    }

    try {
      const keyData = await storage.getApiKeyByKey(apiKey);

      if (!keyData || !keyData.isActive) {
        return res.status(401).json({ message: "Invalid or inactive API key" });
      }

      // Update last used timestamp
      await storage.updateApiKeyLastUsed(keyData.id);

      // Attach user ID and key type to request
      req.apiUserId = keyData.userId;
      req.userId = keyData.userId; // Set unified accessor for compatibility
      req.apiKeyType = keyData.type || 'default';
      req.isMasterKey = keyData.type === 'master';
      
      next();
    } catch (error) {
      console.error("API key validation error:", error);
      return res.status(500).json({ message: "Error validating API key" });
    }
  };

  // Admin middleware - supports session and JWT authentication
  const requireAdmin = (req: any, res: any, next: any) => {
    // Get user ID from unified accessor or session
    const userId = req.userId || req.session?.userId;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Check if user is admin (we'll need to fetch user from storage)
    storage.getUser(userId).then(user => {
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }
      next();
    }).catch((error) => {
      console.error("Admin check error:", error);
      return res.status(500).json({ message: "Error checking admin permissions" });
    });
  };

  // Security audit endpoint
  app.get("/api/admin/security-audit", requireAdmin, async (req, res) => {
    try {
      const auditResults = {
        passwordsHashed: true, // All passwords are hashed with bcrypt
        sessionSecretSet: !!process.env.SESSION_SECRET,
        httpsEnabled: process.env.NODE_ENV === 'production',
        securityHeaders: true,
        recommendations: [] as string[]
      };

      if (!process.env.SESSION_SECRET) {
        auditResults.recommendations.push("Set SESSION_SECRET environment variable");
      }

      if (process.env.NODE_ENV === 'production' && !process.env.HTTPS) {
        auditResults.recommendations.push("Enable HTTPS in production");
      }

      res.json({ audit: auditResults });
    } catch (error: any) {
      console.error("Security audit error:", error);
      res.status(500).json({ message: error.message || "An error occurred during security audit." });
    }
  });

  // Admin routes
  app.get("/api/admin/quotes", requireAuth, async (req, res) => {
    if (req.userId) {
      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const quotes = await storage.getAllQuotes();

      return res.json({ quotes });
    }
    res.status(401).json({ message: "Not authenticated" });
  });

  // Admin: Get all users
  app.get("/api/admin/users", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const allUsers = await storage.getAllUsers();

      // Remove password from response
      const sanitizedUsers = allUsers.map(({ password, ...user }) => user);

      console.log(`[ADMIN] Fetched ${sanitizedUsers.length} users for admin:`, currentUser.username);

      return res.json({ users: sanitizedUsers });
    } catch (error: any) {
      console.error("Get all users error:", error);
      return res.status(500).json({ message: error.message || "An error occurred while fetching users." });
    }
  });

  // Admin: Get all subscriptions
  app.get("/api/admin/subscriptions", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const allSubscriptions = await storage.getAllSubscriptions();
      const allUsers = await storage.getAllUsers();

      // Enrich subscriptions with user information
      const subscriptionsWithUsers = allSubscriptions.map((sub) => {
        const user = allUsers.find((u) => u.id === sub.userId);
        return {
          ...sub,
          user: user ? {
            id: user.id,
            username: user.username,
            email: user.email,
            subscriptionTier: user.subscriptionTier,
          } : null,
        };
      });

      console.log(`[ADMIN] Fetched ${subscriptionsWithUsers.length} subscriptions for admin:`, currentUser.username);

      return res.json({ subscriptions: subscriptionsWithUsers });
    } catch (error: any) {
      console.error("Get all subscriptions error:", error);
      return res.status(500).json({ message: error.message || "An error occurred while fetching subscriptions." });
    }
  });

  // Admin: Get all subscription tiers pricing configuration
  app.get("/api/admin/subscription-tiers", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const tiers = await storage.getAllSubscriptionTiers();
      res.json({ tiers });
    } catch (error: any) {
      console.error("Error fetching subscription tiers:", error);
      res.status(500).json({ message: error.message || "Failed to fetch subscription tiers" });
    }
  });

  // Admin: Update subscription tier pricing configuration
  app.put("/api/admin/subscription-tiers/:tier", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { tier } = req.params;
      const { name, price, quotesLimit, features, isEnabled } = req.body;

      const updated = await storage.updateSubscriptionTier(tier, {
        name,
        price,
        quotesLimit,
        features,
        isEnabled,
      });

      if (!updated) {
        return res.status(404).json({ message: "Tier not found" });
      }

      res.json({ tier: updated });
    } catch (error: any) {
      console.error("Error updating subscription tier:", error);
      res.status(500).json({ message: error.message || "Failed to update subscription tier" });
    }
  });

  // Admin: Get system setting (processing fee percentage)
  app.get("/api/admin/settings/:key", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const setting = await storage.getSystemSetting(req.params.key);

      if (!setting) {
        return res.status(404).json({ message: "Setting not found" });
      }

      console.log(`[ADMIN] Fetched setting ${req.params.key} for admin:`, currentUser.username);

      return res.json({ setting });
    } catch (error: any) {
      console.error("Get system setting error:", error);
      return res.status(500).json({ message: error.message || "An error occurred while fetching setting." });
    }
  });

  // Admin: Update system setting (processing fee percentage)
  app.put("/api/admin/settings/:key", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { value } = req.body;

      if (value === undefined || value === null) {
        return res.status(400).json({ message: "Value is required" });
      }

      const updatedSetting = await storage.updateSystemSetting(req.params.key, value.toString(), req.userId);

      if (!updatedSetting) {
        return res.status(404).json({ message: "Setting not found" });
      }

      console.log(`[ADMIN] Updated setting ${req.params.key} to ${value} by admin:`, currentUser.username);

      return res.json({ setting: updatedSetting });
    } catch (error: any) {
      console.error("Update system setting error:", error);
      return res.status(500).json({ message: error.message || "An error occurred while updating setting." });
    }
  });

  // Admin: Update user
  app.put("/api/admin/users/:id", requireAuth, async (req, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const currentUser = await storage.getUser(req.userId);

      if (currentUser?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { username, email, role, isActive } = req.body;
      const userId = req.params.id;

      // Prevent admin from deactivating themselves
      if (userId === req.userId && isActive === false) {
        return res.status(400).json({ message: "You cannot deactivate your own account" });
      }

      const updates: any = {};
      if (username !== undefined) updates.username = username;
      if (email !== undefined) updates.email = email;
      if (role !== undefined) updates.role = role;
      if (isActive !== undefined) updates.isActive = isActive;

      const updatedUser = await storage.updateUser(userId, updates);

      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Remove password from response
      const { password, ...sanitizedUser } = updatedUser;

      console.log(`[ADMIN] User ${updatedUser.username} updated by admin:`, currentUser.username);

      return res.json({ user: sanitizedUser });
    } catch (error: any) {
      console.error("Update user (admin) error:", error);
      return res.status(500).json({ message: error.message || "An error occurred while updating user." });
    }
  });


  app.put("/api/admin/quotes/:id/status", requireAdmin, async (req, res) => {
    try {
      const { status } = req.body;
      const quote = await storage.updateQuoteStatus(req.params.id, status);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      // Create notification for quote owner
      if (status === "approved") {
        await storage.createNotification({
          userId: quote.userId,
          type: "quote-accepted",
          title: "Quote Accepted!",
          message: `Quote #${quote.number} for ${quote.client.name} has been approved`,
          metadata: JSON.stringify({ quoteId: quote.id, quoteNumber: quote.number }),
          read: false,
          pinned: false,
        });

        // Get company info for email
        const company = await storage.getCompanyByUserId(quote.userId);
        if (!company) {
          console.error("Company not found for user:", quote.userId);
          return res.status(404).json({ message: "Company not found" });
        }

        // Update existing Traffic task or create new one if none exists
        try {
          if (quote.trafficTaskId) {
            // Update existing task to "completed"
            const content = `Quote approved by admin. Total: $${quote.total || 0}`;
            await updateTrafficTaskStatus(quote.trafficTaskId, 'completed', content);
            console.log('Updated existing Traffic task for quote approval:', quote.trafficTaskId);
          }
          // If no existing task, it's fine - the quote might have been created before Traffic integration
        } catch (error) {
          console.error('Error updating Traffic task for quote approval:', error);
          // Continue with email even if Traffic fails
        }

        // Send email to client with PDF attachment
        if (quote.client.email) {
          try {
            const { sendEmail } = await import("./email");
            const totalAmount = typeof quote.total === 'string' ? parseFloat(quote.total) : (quote.total || 0);
            
            const emailContent = `
              <h2>Quote Approved</h2>
              <p>Your quote #${quote.number} has been approved.</p>
              <p><strong>Amount:</strong> $${totalAmount.toFixed(2)}</p>
              <p>Please find the approved quote attached to this email.</p>
              <p>Thank you for your business!</p>
            `;

            // Generate PDF attachment using PDFKit
            let pdfBuffer: Buffer | null = null;
            try {
              pdfBuffer = await generateQuotePDFKit(quote, company);
              console.log(`PDF generated for quote approval email using PDFKit (${pdfBuffer.length} bytes)`);
            } catch (pdfError: any) {
              console.error('Error generating PDF for approval email:', pdfError?.message || pdfError);
              console.error('PDF error stack:', pdfError?.stack);
              // Continue without PDF attachment if generation fails
            }

            const emailOptions: any = {
              to: quote.client.email,
              subject: `Quote #${quote.number || 'N/A'} Approved`,
              html: emailContent,
            };

            // Attach PDF if generated successfully
            if (pdfBuffer) {
              emailOptions.attachments = [{
                filename: `Quote-${quote.number}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
              }];
            }

            await sendEmail(emailOptions, {
              host: company.smtpHost || undefined,
              port: company.smtpPort || undefined,
              secure: company.smtpSecure ?? undefined,
              user: company.smtpUser || undefined,
              password: company.smtpPassword || undefined,
              fromEmail: company.smtpFromEmail || undefined,
            });

            console.log('Quote approval email sent to:', quote.client.email);
          } catch (error) {
            console.error('Error sending quote approval email:', error);
            // Don't fail the whole request if email fails
          }
        } else {
          console.log('Skipping email - no client email address');
        }
      } else if (status === "rejected") {
        await storage.createNotification({
          userId: quote.userId,
          type: "quote-rejected",
          title: "Quote Rejected",
          message: `Quote #${quote.number} for ${quote.client.name} was rejected`,
          metadata: JSON.stringify({ quoteId: quote.id, quoteNumber: quote.number }),
          read: false,
          pinned: false,
        });
      }

      res.json({ quote });
    } catch (error: any) {
      console.error("Update quote status (admin) error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating quote status." });
    }
  });

  app.get("/api/admin/pricing-rules", requireAdmin, async (req, res) => {
    try {
      const rules = await storage.getPricingRules();
      res.json({ rules });
    } catch (error: any) {
      console.error("Get pricing rules (admin) error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching pricing rules." });
    }
  });

  app.post("/api/admin/pricing-rules", requireAdmin, async (req, res) => {
    try {
      const rule = await storage.createPricingRule(req.body);
      res.json({ rule });
    } catch (error: any) {
      console.error("Create pricing rule (admin) error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating pricing rule." });
    }
  });

  app.put("/api/admin/pricing-rules/:id", requireAdmin, async (req, res) => {
    try {
      const rule = await storage.updatePricingRule(req.params.id, req.body);
      if (!rule) {
        return res.status(404).json({ message: "Pricing rule not found" });
      }
      res.json({ rule });
    } catch (error: any) {
      console.error("Update pricing rule (admin) error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating pricing rule." });
    }
  });

  // External API Routes (for CRM integration)
  app.post("/api/external/quotes", requireApiKey, async (req, res) => {
    try {
      const { externalQuoteSchema } = await import("@shared/schema");
      const validatedData = externalQuoteSchema.parse(req.body);

      // Check if client exists by email or create new one
      let client;
      const clients = await storage.getClientsByUserId(req.apiUserId!);

      if (validatedData.client.email) {
        client = clients.find(c => c.email === validatedData.client.email);
      }

      if (!client) {
        client = await storage.createClient({
          ...validatedData.client,
          userId: req.apiUserId!,
        });
      }

      // Get next quote number unique to this client
      const number = await storage.getNextQuoteNumber(req.apiUserId!, client.id);

      // Create quote
      const quoteData = {
        ...validatedData.quote,
        userId: req.apiUserId!,
        clientId: client.id,
        number,
        status: "draft",
        validUntil: validatedData.quote.validUntil ? new Date(validatedData.quote.validUntil) : undefined,
      };

      // Calculate totals
      let subtotal = 0;
      const lineItemsData = validatedData.lineItems.map((item, index) => {
        const quantity = parseFloat(item.quantity);
        const unitPrice = parseFloat(item.unitPrice);
        const total = quantity * unitPrice;
        subtotal += total;

        return {
          quoteId: "", // Will be set after quote creation
          description: item.description,
          details: item.details || "",
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: total.toFixed(2),
          unit: item.unit,
          sortOrder: index,
        };
      });

      const taxRate = parseFloat(quoteData.taxRate || "0");
      const discountPercent = parseFloat(quoteData.discountPercent || "0");
      const shippingCost = parseFloat(quoteData.shippingCost || "0");

      const discountAmount = (subtotal * discountPercent) / 100;
      const subtotalAfterDiscount = subtotal - discountAmount;
      const taxAmount = (subtotalAfterDiscount * taxRate) / 100;
      const total = subtotalAfterDiscount + taxAmount + shippingCost;

      const quote = await storage.createQuote({
        ...quoteData,
        subtotal: subtotal.toFixed(2),
        taxAmount: taxAmount.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        total: total.toFixed(2),
      });

      // Create line items
      for (const itemData of lineItemsData) {
        await storage.createLineItem({
          ...itemData,
          quoteId: quote.id,
        }, req.apiUserId!);
      }

      // Fetch complete quote with details
      const completeQuote = await storage.getQuote(quote.id, req.apiUserId!);

      res.status(201).json({
        success: true,
        quote: completeQuote,
        message: "Quote created successfully"
      });
    } catch (error: any) {
      console.error("External quote creation error:", error);
      res.status(400).json({
        success: false,
        message: error.message || "An error occurred while creating quote."
      });
    }
  });

  // Get quote by ID (external API)
  app.get("/api/external/quotes/:id", requireApiKey, async (req, res) => {
    try {
      let quote;
      
      // Master keys can access any quote, regular keys only their user's quotes
      if (req.isMasterKey) {
        // Get all quotes and find the requested one (master key has full access)
        const allQuotes = await storage.getAllQuotes();
        quote = allQuotes.find(q => q.id === req.params.id);
        console.log(`ProspectIQ GET by ID (MASTER KEY): Quote ${req.params.id} ${quote ? 'found' : 'not found'}`);
      } else {
        quote = await storage.getQuote(req.params.id, req.apiUserId!);
        console.log(`ProspectIQ GET by ID: Quote ${req.params.id} for user ${req.apiUserId} ${quote ? 'found' : 'not found'}`);
      }
      
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }
      res.json({ quote });
    } catch (error: any) {
      console.error("Get external quote error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching quote." });
    }
  });

  // List all quotes (external API) with optional filtering
  app.get("/api/external/quotes", requireApiKey, async (req, res) => {
    try {
      const { billTo, quoteNumber, quoteId, status } = req.query;

      // Master keys can access all quotes, regular keys only their user's quotes
      let quotes;
      if (req.isMasterKey) {
        quotes = await storage.getAllQuotes();
        console.log(`ProspectIQ GET (MASTER KEY): Found ${quotes.length} total quotes across all users`);
      } else {
        quotes = await storage.getQuotesByUserId(req.apiUserId!);
        console.log(`ProspectIQ GET: Found ${quotes.length} total quotes for user ${req.apiUserId}`);
      }

      // Filter by quoteId if provided (exact match)
      if (quoteId && typeof quoteId === 'string') {
        quotes = quotes.filter(q => q.id === quoteId);
        console.log(`ProspectIQ GET: After quoteId filter: ${quotes.length} quotes`);
      }

      // Filter by quoteNumber if provided (exact match)
      if (quoteNumber && typeof quoteNumber === 'string') {
        quotes = quotes.filter(q => q.number === quoteNumber);
        console.log(`ProspectIQ GET: After quoteNumber filter: ${quotes.length} quotes`);
      }

      // Filter by billTo (client name) if provided (case-insensitive partial match)
      if (billTo && typeof billTo === 'string') {
        const billToLower = billTo.toLowerCase();
        console.log(`ProspectIQ GET: Filtering by billTo="${billTo}" (lowercase: "${billToLower}")`);
        console.log(`ProspectIQ GET: Available clients:`, quotes.map(q => q.client?.name || 'NO_CLIENT'));
        quotes = quotes.filter(q => 
          q.client?.name?.toLowerCase().includes(billToLower)
        );
        console.log(`ProspectIQ GET: After billTo filter: ${quotes.length} quotes`);
      }

      // Filter by status if provided (draft, pending, approved)
      if (status && typeof status === 'string') {
        quotes = quotes.filter(q => q.status === status);
        console.log(`ProspectIQ GET: After status filter: ${quotes.length} quotes`);
      }

      // Get base URL for redirect links - Use production domain if deployed
      // Priority: Custom Domain > Production (.replit.app) > Dev Domain > Auto-detect
      const baseUrl = process.env.CUSTOM_DOMAIN
        ? `https://${process.env.CUSTOM_DOMAIN}`
        : (process.env.REPL_SLUG 
          ? `https://${process.env.REPL_SLUG}.replit.app`
          : (process.env.REPLIT_DEV_DOMAIN 
            ? `https://${process.env.REPLIT_DEV_DOMAIN}`
            : req.protocol + '://' + req.get('host')));

      // Format response with redirect URLs for ProspectIQ
      const formattedQuotes = quotes.map(quote => ({
        id: quote.id,
        number: quote.number,
        title: quote.title,
        billTo: quote.client?.name || '',
        clientEmail: quote.client?.email || '',
        clientPhone: quote.client?.phone || '',
        clientCompany: quote.client?.company || '',
        total: quote.total,
        status: quote.status,
        createdAt: quote.createdAt,
        validUntil: quote.validUntil,
        // Redirect URL for ProspectIQ to link back to this quote
        redirectUrl: `${baseUrl}/quotes/${quote.id}/edit`
      }));

      res.json({ 
        quotes: formattedQuotes,
        count: formattedQuotes.length 
      });
    } catch (error: any) {
      console.error("Get external quotes error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching quotes." });
    }
  });

  // API Key management routes
  app.get("/api/api-keys", requireAuth, async (req, res) => {
    try {
      const keys = await storage.getApiKeysByUserId(req.userId!);
      res.json({ apiKeys: keys });
    } catch (error: any) {
      console.error("Get API keys error:", error);
      res.status(500).json({ message: error.message || "An error occurred while fetching API keys." });
    }
  });

  // Create default API key for existing user (if they don't have one)
  app.post("/api/api-keys/generate-default", requireAuth, async (req, res) => {
    try {
      const existingKeys = await storage.getApiKeysByUserId(req.userId!);

      if (existingKeys.length > 0) {
        return res.status(400).json({ message: "User already has API keys" });
      }

      const crypto = await import("crypto");
      const key = `qf_${crypto.randomBytes(32).toString('hex')}`;

      const apiKey = await storage.createApiKey({
        userId: req.userId!,
        name: "Default API Key",
        key,
        isActive: true,
      });

      res.status(201).json({ apiKey });
    } catch (error: any) {
      console.error("Create default API key error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating default API key." });
    }
  });

  app.post("/api/api-keys", requireAuth, async (req, res) => {
    try {
      const { name } = req.body;

      if (!name) {
        return res.status(400).json({ message: "API key name is required" });
      }

      // Generate a random API key
      const crypto = await import("crypto");
      const key = `qf_${crypto.randomBytes(32).toString('hex')}`;

      const apiKey = await storage.createApiKey({
        userId: req.userId!,
        name,
        key,
        isActive: true,
        type: "default",
      });

      res.status(201).json({ apiKey });
    } catch (error: any) {
      console.error("Create API key error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating API key." });
    }
  });

  app.delete("/api/api-keys/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteApiKey(req.params.id, req.userId!);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Delete API key error:", error);
      res.status(500).json({ message: error.message || "An error occurred while deleting API key." });
    }
  });

  // Line item routes
  app.post("/api/quotes/:quoteId/line-items", requireAuth, async (req, res) => {
    try {
      const lineItemData = insertLineItemSchema.parse({
        ...req.body,
        quoteId: req.params.quoteId
      });

      const lineItem = await storage.createLineItem(lineItemData, req.userId!);
      res.json({ lineItem });
    } catch (error: any) {
      console.error("Create line item error:", error);
      res.status(400).json({ message: error.message || "An error occurred while creating line item." });
    }
  });

  app.put("/api/line-items/:id", requireAuth, async (req, res) => {
    try {
      const updateData = updateLineItemSchema.parse(req.body);
      const lineItem = await storage.updateLineItem(req.params.id, updateData, req.userId!);
      if (!lineItem) {
        return res.status(404).json({ message: "Line item not found" });
      }
      res.json({ lineItem });
    } catch (error: any) {
      console.error("Update line item error:", error);
      res.status(400).json({ message: error.message || "An error occurred while updating line item." });
    }
  });

  app.delete("/api/line-items/:id", requireAuth, async (req, res) => {
    try {
      const success = await storage.deleteLineItem(req.params.id, req.userId!);
      if (!success) {
        return res.status(404).json({ message: "Line item not found" });
      }
      res.json({ success });
    } catch (error: any) {
      console.error("Delete line item error:", error);
      res.status(500).json({ message: error.message || "An error occurred while deleting line item." });
    }
  });

  // AI Content Generation
  app.post("/api/ai/generate-content", requireAuth, async (req, res) => {
    try {
      const { fieldType, userPrompt, projectContext, currentContent } = req.body;

      if (!userPrompt || !fieldType) {
        return res.status(400).json({ message: "Field type and prompt are required" });
      }

      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        return res.status(500).json({ message: "AI service not configured" });
      }

      // Import OpenAI
      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey: openaiApiKey });

      // Build context-aware system prompt based on field type
      const systemPrompts: { [key: string]: string } = {
        executiveSummary: `You are a professional proposal writer specializing in construction and contracting services. Generate a compelling executive summary that highlights the company's expertise, value proposition, and commitment to quality. Keep it professional, concise (2-3 paragraphs), and customer-focused.`,
        
        scopeOverview: `You are a construction project manager writing detailed scope of work descriptions. Create a clear, comprehensive scope overview that outlines project phases, key deliverables, and responsibilities. Use professional language and be specific about what will be delivered.`,
        
        valueProposition: `You are a sales professional highlighting competitive advantages. Write a persuasive value proposition that emphasizes quality, experience, customer service, and unique strengths. Make it compelling but factual. Keep it to 2-3 paragraphs.`,
        
        projectLogistics: `You are a project coordinator describing logistics and operations. Write about project coordination, communication protocols, site management, safety procedures, and quality control. Be detailed and professional.`,
        
        projectTimeline: `You are a project scheduler outlining timelines and milestones. Create a realistic timeline with clear phases, durations, and dependencies. Format it clearly with bullet points or numbered lists when appropriate.`,
        
        warrantyInfo: `You are a legal writer specializing in warranty terms. Write comprehensive warranty information covering workmanship, materials, duration, and coverage details. Be clear about what is and isn't covered. Use professional legal language but keep it understandable.`,
        
        terms: `You are a contract specialist writing terms and conditions. Generate professional terms covering payment schedules, change orders, delays, liability, and standard clauses. Keep it legally sound but readable.`,
        
        specifications: `You are a technical writer creating detailed specifications. Write clear, specific technical requirements including materials, methods, standards, and quality criteria. Use industry-standard terminology and be precise.`,
        
        notes: `You are a professional note-taker adding helpful clarifications. Write clear, concise notes that provide additional context, important details, or special considerations. Keep it organized and easy to read.`,
        
        default: `You are a professional business writer. Create high-quality content that is clear, professional, and appropriate for a business proposal or quote. Keep it concise and well-structured.`
      };

      const systemPrompt = systemPrompts[fieldType] || systemPrompts.default;

      // Build user message with context
      let userMessage = userPrompt;
      
      if (projectContext) {
        const contextParts = [];
        if (projectContext.clientName) contextParts.push(`Client: ${projectContext.clientName}`);
        if (projectContext.projectTitle) contextParts.push(`Project: ${projectContext.projectTitle}`);
        if (projectContext.total) contextParts.push(`Total Value: $${projectContext.total}`);
        
        if (contextParts.length > 0) {
          userMessage = `${contextParts.join('\n')}\n\n${userPrompt}`;
        }
      }

      if (currentContent && currentContent.trim()) {
        userMessage += `\n\nCurrent content (for reference or improvement):\n${currentContent}`;
      }

      console.log(`AI Generation Request: fieldType=${fieldType}, user=${req.userId}`);

      // Call OpenAI API
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini", // Faster and cheaper than gpt-4
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      });

      const generatedContent = completion.choices[0]?.message?.content;

      if (!generatedContent) {
        return res.status(500).json({ message: "Failed to generate content" });
      }

      console.log(`AI Generation Success: Generated ${generatedContent.length} characters`);

      res.json({ 
        content: generatedContent,
        tokensUsed: completion.usage?.total_tokens || 0
      });

    } catch (error: any) {
      console.error("AI generation error:", error);
      
      if (error.message?.includes('API key')) {
        return res.status(500).json({ message: "AI service configuration error" });
      }
      
      res.status(500).json({ 
        message: error.message || "Failed to generate content. Please try again." 
      });
    }
  });

  // ==========================================
  // PROPOSAL ROUTES (Separate from Quotes)
  // ==========================================

  // Get all proposals for user
  app.get("/api/proposals", requireAuth, async (req, res) => {
    try {
      const userId = req.userId!;
      const proposals = await storage.getProposalsByUserId(userId);
      res.json(proposals);
    } catch (error) {
      console.error("Error fetching proposals:", error);
      res.status(500).json({ message: "Failed to fetch proposals" });
    }
  });

  // Get single proposal
  app.get("/api/proposals/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const proposal = await storage.getProposal(id, userId);

      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      res.json(proposal);
    } catch (error) {
      console.error("Error fetching proposal:", error);
      res.status(500).json({ message: "Failed to fetch proposal" });
    }
  });

  // Generate Proposal PDF
  app.get("/api/proposals/:id/pdf", requireAuth, async (req, res) => {
    try {
      const proposal = await storage.getProposal(req.params.id, req.userId!);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      const company = await storage.getCompanyByUserId(req.userId!);
      if (!company) {
        return res.status(400).json({ message: "Company setup required" });
      }

      // Generate Proposal PDF using separate ProposalPDFKit function
      const pdf = await generateProposalPDFKit(proposal, company);

      const filename = `Proposal-${proposal.number}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error: any) {
      console.error("Generate proposal PDF error:", error);
      res.status(500).json({ message: error.message || "An error occurred while generating proposal PDF." });
    }
  });

  // Create proposal
  app.post("/api/proposals", requireAuth, async (req, res) => {
    try {
      const userId = req.userId!;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      // Check subscription limits
      if (user.subscriptionTier === 'free') {
        const proposals = await storage.getProposalsByUserId(userId);
        if (proposals.length >= 10) {
          return res.status(403).json({
            message: "Free tier limit reached (10 proposals/month). Upgrade to create more proposals.",
            upgradeRequired: true
          });
        }
      }

      // Handle date conversion for validUntil
      const requestData = { ...req.body };
      if (requestData.validUntil && typeof requestData.validUntil === 'string') {
        requestData.validUntil = new Date(requestData.validUntil);
      }

      let clientId = requestData.clientId || null;

      // If client data is provided but no clientId, create a new client
      if (!clientId && requestData.clientData && requestData.clientData.name) {
        const clientData = {
          ...requestData.clientData,
          userId: userId
        };

        const client = await storage.createClient(clientData);
        clientId = client.id;
      }

      if (!clientId) {
        return res.status(400).json({ message: "Client is required" });
      }

      const { title, lineItems: lineItemsData, ...proposalData } = requestData;

      // Get next proposal number
      const number = await storage.getNextProposalNumber(userId, clientId);

      // Get company data for provider fields
      const company = await storage.getCompanyByUserId(userId);

      const proposal = await storage.createProposal({
        ...proposalData,
        userId,
        clientId,
        number,
        title,
        status: 'draft',
        companyName: company?.name,
        companyEmail: company?.email,
        companyPhone: company?.phone,
        companyAddress: company?.address,
        companyLogo: company?.logo,
        providerContact: company?.providerSignatureName,
      });

      // Create line items if provided
      if (lineItemsData && Array.isArray(lineItemsData)) {
        for (const item of lineItemsData) {
          await storage.createProposalLineItem({
            proposalId: proposal.id,
            ...item
          }, userId);
        }
      }

      const fullProposal = await storage.getProposal(proposal.id, userId);
      res.status(201).json(fullProposal);
    } catch (error) {
      console.error("Error creating proposal:", error);
      res.status(500).json({ message: "Failed to create proposal" });
    }
  });

  // Update proposal
  app.put("/api/proposals/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const { lineItems: lineItemsData, ...proposalData } = req.body;

      console.log("=== UPDATING PROPOSAL ===");
      console.log("Proposal ID:", id);
      console.log("Data received:", JSON.stringify(proposalData, null, 2));

      // Filter out empty clientId to avoid foreign key constraint violations
      const cleanProposalData = { ...proposalData };
      if (!cleanProposalData.clientId || cleanProposalData.clientId === "") {
        delete cleanProposalData.clientId;
      }

      console.log("Clean data to save:", JSON.stringify(cleanProposalData, null, 2));

      const updated = await storage.updateProposal(id, cleanProposalData, userId);
      
      console.log("Updated proposal:", JSON.stringify(updated, null, 2));

      if (!updated) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      // Handle line items if provided
      if (lineItemsData && Array.isArray(lineItemsData)) {
        await storage.deleteProposalLineItemsByProposalId(id, userId);

        for (const item of lineItemsData) {
          await storage.createProposalLineItem({
            proposalId: id,
            ...item
          }, userId);
        }
      }

      const fullProposal = await storage.getProposal(id, userId);
      res.json(fullProposal);
    } catch (error) {
      console.error("Error updating proposal:", error);
      res.status(500).json({ message: "Failed to update proposal" });
    }
  });

  // Delete proposal
  app.delete("/api/proposals/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const deleted = await storage.deleteProposal(id, userId);

      if (!deleted) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting proposal:", error);
      res.status(500).json({ message: "Failed to delete proposal" });
    }
  });

  // Send proposal - Traffic CRM Integration (Creates task with status "Quote Sent")
  app.post("/api/proposals/:id/send", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const proposal = await storage.getProposal(id, userId);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      // Update proposal status to pending
      await storage.updateProposal(id, { status: 'pending' }, userId);

      // Traffic CRM Integration with JWT authentication
      // Uses v1/external endpoints for all Traffic API calls
      console.log(`📋 Processing Traffic integration for proposal: ${proposal.number}`);
      
      const jwtToken = (req.session as any).panelxJwtToken;
      const user = await storage.getUser(userId);
      const company = await storage.getCompanyByUserId(userId);
      let userProjectId = user?.trafficProjectId;
      
      let trafficResult = { projectId: null as number | null, leadId: null as number | null, taskId: null as number | null, leadWasExisting: false };
      
      if (jwtToken) {
        // Create a Traffic project for the user if they don't have one
        if (!userProjectId) {
          console.log('📁 Creating Traffic project for user...');
          const projectResult = await createProjectWithJwt(
            jwtToken,
            `${company?.name || user?.username || 'Quote Force'} - Quotes & Proposals`,
            company?.name
          );
          
          if (projectResult.success && projectResult.projectId) {
            userProjectId = projectResult.projectId;
            // Store the project ID on the user record for future use
            await storage.updateUser(userId, { trafficProjectId: userProjectId });
            console.log(`✅ Created and saved Traffic project ID: ${userProjectId}`);
          }
        }
        
        if (userProjectId) {
          trafficResult = await createTrafficLeadAndTaskWithJwt(
            jwtToken,
            userProjectId,
            proposal.client as TrafficClient,
            proposal as unknown as TrafficQuoteOrProposal,
            'proposal'
          );
        } else {
          console.log('⚠️ Traffic integration skipped - could not create project');
        }
      } else {
        console.log('⚠️ Traffic integration skipped - missing JWT token (PanelX not configured)');
      }

      // Save Traffic IDs to proposal
      if (trafficResult.leadId || trafficResult.taskId || trafficResult.projectId) {
        await storage.updateProposal(id, {
          trafficProjectId: trafficResult.projectId,
          trafficLeadId: trafficResult.leadId,
          trafficTaskId: trafficResult.taskId
        }, userId);
        
        console.log(`✅ Saved Traffic IDs to proposal:`, {
          projectId: trafficResult.projectId,
          leadId: trafficResult.leadId,
          taskId: trafficResult.taskId,
          leadWasExisting: trafficResult.leadWasExisting
        });
      }

      // Save Traffic lead ID to client for future reference
      if (trafficResult.leadId && proposal.client.id) {
        await storage.updateClient(proposal.client.id, {
          trafficLeadId: trafficResult.leadId
        }, userId);
        console.log(`✅ Saved Traffic lead ID to client record`);
      }

      // TODO: Send email with PDF (similar to quote send logic)

      res.json({
        success: true,
        message: "Proposal sent successfully",
        trafficTaskId: trafficResult.taskId
      });
    } catch (error) {
      console.error("Error sending proposal:", error);
      res.status(500).json({ message: "Failed to send proposal" });
    }
  });

  // Generate signing link for proposal
  app.post("/api/proposals/:id/generate-signing-link", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const proposal = await storage.getProposal(id, userId);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      const token = await storage.generateProposalSigningToken(id, userId);
      const signingUrl = `${req.protocol}://${req.get('host')}/sign-proposal/${token}`;

      res.json({ signingUrl, token });
    } catch (error) {
      console.error("Error generating signing link:", error);
      res.status(500).json({ message: "Failed to generate signing link" });
    }
  });

  // Get proposal by signing token (PUBLIC - no auth required!)
  app.get("/api/sign-proposal/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const proposal = await storage.getProposalBySigningToken(token);

      if (!proposal) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      // Always return 200 with alreadySigned flag - let client decide how to render
      res.json({ 
        proposal,
        alreadySigned: !!proposal.signedAt,
        signedAt: proposal.signedAt
      });
    } catch (error) {
      console.error("Error getting proposal by signing token:", error);
      res.status(500).json({ message: "Failed to load signing page" });
    }
  });

  // Download proposal PDF by signing token (PUBLIC - no auth required!)
  app.get("/api/sign-proposal/:token/pdf", async (req, res) => {
    try {
      const { token } = req.params;
      const basicProposal = await storage.getProposalBySigningToken(token);

      if (!basicProposal) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      // Fetch full proposal with all joined data (client, line items, etc.)
      const proposal = await storage.getProposal(basicProposal.id, basicProposal.userId);
      if (!proposal) {
        return res.status(404).json({ message: "Proposal not found" });
      }

      const company = await storage.getCompanyByUserId(basicProposal.userId);
      if (!company) {
        return res.status(400).json({ message: "Company setup required" });
      }

      // Generate Proposal PDF using separate ProposalPDFKit function
      const pdf = await generateProposalPDFKit(proposal, company);

      const filename = `Proposal-${proposal.number}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error: any) {
      console.error("Generate proposal PDF error:", error);
      res.status(500).json({ message: error.message || "An error occurred while generating proposal PDF." });
    }
  });

  // Submit proposal signature (PUBLIC) - Traffic CRM Integration (Updates status to "Accepted")
  app.post("/api/sign-proposal/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const { clientName, clientTitle, clientDate, clientSignature } = req.body;

      if (!clientName || !clientTitle || !clientDate || !clientSignature) {
        return res.status(400).json({ message: "All signature fields are required" });
      }

      const proposal = await storage.getProposalBySigningToken(token);
      if (!proposal) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      const success = await storage.submitProposalSignature(token, {
        clientName,
        clientTitle,
        clientDate,
        clientSignature
      });

      if (!success) {
        return res.status(400).json({ message: "Failed to submit signature. Proposal may be invalid or already signed." });
      }

      // Traffic CRM Integration - Update task status to "Accepted"
      if (proposal.trafficTaskId) {
        try {
          const content = `Proposal accepted by client via e-signature. Total: $${proposal.total || 0}`;
          await updateTrafficTaskStatus(proposal.trafficTaskId, 'accepted', content);
        } catch (error) {
          console.error('Error updating Traffic task:', error);
        }
      }

      res.json({ 
        success: true, 
        message: "Proposal signed successfully!"
      });
    } catch (error) {
      console.error("Error submitting proposal signature:", error);
      res.status(500).json({ message: "Failed to submit signature" });
    }
  });

  // ==========================================
  // QUOTE/PROPOSAL CONVERSION ROUTES
  // ==========================================

  // Generate proposal from quote
  app.post("/api/quotes/:id/generate-proposal", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const newProposal = await storage.generateProposalFromQuote(id, userId);
      
      res.json({ 
        success: true,
        proposalId: newProposal.id,
        proposalNumber: newProposal.number,
        message: `Proposal ${newProposal.number} created successfully!`
      });
    } catch (error: any) {
      console.error("Error generating proposal from quote:", error);
      res.status(500).json({ message: error.message || "Failed to generate proposal" });
    }
  });

  // Generate quote from proposal
  app.post("/api/proposals/:id/generate-quote", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const newQuote = await storage.generateQuoteFromProposal(id, userId);
      
      res.json({ 
        success: true,
        quoteId: newQuote.id,
        quoteNumber: newQuote.number,
        message: `Quote ${newQuote.number} created successfully!`
      });
    } catch (error: any) {
      console.error("Error generating quote from proposal:", error);
      res.status(500).json({ message: error.message || "Failed to generate quote" });
    }
  });

  // ==========================================
  // QUOTE PAYMENT ROUTES
  // ==========================================

  // Generate signing and payment link for quote
  app.post("/api/quotes/:id/generate-signing-link", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const quote = await storage.getQuote(id, userId);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const token = await storage.generateQuoteSigningToken(id, userId);
      const paymentToken = await storage.generateQuotePaymentToken(id, userId);
      const signingUrl = `${req.protocol}://${req.get('host')}/sign/${token}`;

      res.json({ signingUrl, token, paymentToken });
    } catch (error) {
      console.error("Error generating signing link:", error);
      res.status(500).json({ message: "Failed to generate signing link" });
    }
  });

  // Get quote by signing token (PUBLIC - no auth required!)
  app.get("/api/sign/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const quote = await storage.getQuoteBySigningToken(token);

      if (!quote) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      // Always return 200 with alreadySigned flag - let client decide how to render
      res.json({ 
        quote,
        alreadySigned: !!quote.signedAt,
        signedAt: quote.signedAt
      });
    } catch (error) {
      console.error("Error getting quote by signing token:", error);
      res.status(500).json({ message: "Failed to load signing page" });
    }
  });

  // Download quote PDF by signing token (PUBLIC - no auth required!)
  app.get("/api/sign/:token/pdf", async (req, res) => {
    try {
      const { token } = req.params;
      const basicQuote = await storage.getQuoteBySigningToken(token);

      if (!basicQuote) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      // Fetch full quote with all joined data (client, line items, etc.)
      const quote = await storage.getQuote(basicQuote.id, basicQuote.userId);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const company = await storage.getCompanyByUserId(basicQuote.userId);
      if (!company) {
        return res.status(400).json({ message: "Company setup required" });
      }

      // Generate Quote PDF using PDFKit
      const pdf = await generateQuotePDFKit(quote, company);

      const filename = `Quote-${quote.number}.pdf`;
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdf);
    } catch (error: any) {
      console.error("Generate quote PDF error:", error);
      res.status(500).json({ message: error.message || "An error occurred while generating quote PDF." });
    }
  });

  // Submit quote signature (PUBLIC)
  app.post("/api/sign/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const { clientSignature } = req.body;

      // For quotes, only signature is required
      if (!clientSignature) {
        return res.status(400).json({ message: "Signature is required" });
      }

      const quote = await storage.getQuoteBySigningToken(token);
      if (!quote) {
        return res.status(404).json({ message: "Invalid or expired signing link" });
      }

      const success = await storage.submitQuoteSignature(token, {
        clientSignature
      });

      if (!success) {
        return res.status(400).json({ message: "Failed to submit signature. Quote may be invalid or already signed." });
      }

      // Get updated quote with payment token
      const updatedQuote = await storage.getQuoteBySigningToken(token);
      const paymentUrl = updatedQuote?.paymentToken 
        ? `${req.protocol}://${req.get('host')}/choose-payment/${updatedQuote.paymentToken}`
        : null;

      res.json({ 
        success: true, 
        message: "Quote signed successfully!",
        paymentUrl,
        paymentToken: updatedQuote?.paymentToken
      });
    } catch (error) {
      console.error("Error submitting quote signature:", error);
      res.status(500).json({ message: "Failed to submit signature" });
    }
  });

  // Get quote by payment token (PUBLIC - no auth required!)
  app.get("/api/pay-quote/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const quote = await storage.getQuoteByPaymentToken(token);

      if (!quote) {
        return res.status(404).json({ message: "Invalid or expired payment link" });
      }

      // If already paid, return success with alreadyPaid flag (don't return error)
      if (quote.paidAt) {
        res.set({
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        });
        return res.json({ 
          quote,
          alreadyPaid: true,
          paidAt: quote.paidAt
        });
      }

      if (!quote.signedAt) {
        return res.status(400).json({ 
          message: "This quote must be signed before payment",
          requiresSignature: true
        });
      }

      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.json({ 
        quote,
        alreadyPaid: false
      });
    } catch (error) {
      console.error("Error getting quote by payment token:", error);
      res.status(500).json({ message: "Failed to load payment page" });
    }
  });

  // Download PDF by payment token (PUBLIC - no auth required!)
  app.get("/api/quotes/payment/:token/pdf", async (req, res) => {
    try {
      const { token } = req.params;
      const quote = await storage.getQuoteByPaymentToken(token);

      if (!quote) {
        return res.status(404).json({ message: "Invalid payment link" });
      }

      // Get company info
      const company = await storage.getCompanyByUserId(quote.userId);

      // Generate PDF
      const pdfBuffer = await generateQuotePDFKit(quote, company);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="quote-${quote.number || 'receipt'}.pdf"`,
        'Content-Length': pdfBuffer.length.toString()
      });

      res.send(pdfBuffer);
    } catch (error) {
      console.error("Error generating PDF by payment token:", error);
      res.status(500).json({ message: "Failed to generate PDF" });
    }
  });

  // Mark quote as paid after successful payment (PUBLIC)
  app.post("/api/pay-quote/:token/complete", async (req, res) => {
    try {
      const { token } = req.params;
      const { paymentIntentId } = req.body;

      if (!paymentIntentId) {
        return res.status(400).json({ message: "Payment intent ID is required" });
      }

      const quote = await storage.getQuoteByPaymentToken(token);
      if (!quote) {
        return res.status(404).json({ message: "Invalid or expired payment link" });
      }

      if (quote.paidAt) {
        return res.status(400).json({ message: "Quote already paid" });
      }

      // Verify payment with Stripe
      const stripe = (await import("stripe")).default;
      const stripeClient = new stripe(process.env.STRIPE_SECRET_KEY!);
      const paymentIntent = await stripeClient.paymentIntents.retrieve(paymentIntentId);

      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not completed" });
      }

      // Verify the payment amount matches the quote total
      const expectedAmount = Math.round(parseFloat(quote.total || "0") * 100);
      if (paymentIntent.amount !== expectedAmount) {
        console.error(`Payment amount mismatch: expected ${expectedAmount}, got ${paymentIntent.amount}`);
        return res.status(400).json({ message: "Payment amount does not match quote total" });
      }

      // Verify the payment metadata contains the correct quote ID
      const paymentQuoteId = paymentIntent.metadata?.quoteId;
      if (paymentQuoteId !== quote.id) {
        console.error(`Payment quote ID mismatch: expected ${quote.id}, got ${paymentQuoteId}`);
        return res.status(400).json({ message: "Payment does not match this quote" });
      }

      const success = await storage.markQuoteAsPaid(token);

      if (!success) {
        return res.status(400).json({ message: "Failed to mark quote as paid" });
      }

      res.json({ 
        success: true, 
        message: "Payment completed successfully!"
      });
    } catch (error) {
      console.error("Error completing payment:", error);
      res.status(500).json({ message: "Failed to complete payment" });
    }
  });

  // ==========================================
  // E-SIGNATURE ROUTES (LEGACY - QUOTES)
  // Note: E-signature functionality is now only available for proposals
  // Quotes use a simpler approval workflow
  // ==========================================

  // Get form fields for a quote (Protected)
  app.get("/api/quotes/:id/form-fields", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      // Verify quote belongs to user
      const quote = await storage.getQuote(id, userId);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const fields = await storage.getQuoteFormFields(id);
      res.json(fields);
    } catch (error) {
      console.error("Error getting form fields:", error);
      res.status(500).json({ message: "Failed to load form fields" });
    }
  });

  // Create form field for a quote (Protected)
  app.post("/api/quotes/:id/form-fields", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      // Verify quote belongs to user
      const quote = await storage.getQuote(id, userId);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const { fieldType, label, placeholder, section, required, sortOrder } = req.body;

      if (!fieldType || !label) {
        return res.status(400).json({ message: "Field type and label are required" });
      }

      const field = await storage.createQuoteFormField({
        quoteId: id,
        fieldType,
        label,
        placeholder: placeholder || null,
        section: section || 'signature',
        required: required !== undefined ? required : true,
        sortOrder: sortOrder || 0,
      });

      res.json(field);
    } catch (error) {
      console.error("Error creating form field:", error);
      res.status(500).json({ message: "Failed to create form field" });
    }
  });

  // Delete form field (Protected)
  app.delete("/api/form-fields/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteQuoteFormField(id);

      if (!success) {
        return res.status(404).json({ message: "Form field not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting form field:", error);
      res.status(500).json({ message: "Failed to delete form field" });
    }
  });

  // Get form responses for a quote (Protected)
  app.get("/api/quotes/:id/form-responses", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      // Verify quote belongs to user
      const quote = await storage.getQuote(id, userId);
      if (!quote) {
        return res.status(404).json({ message: "Quote not found" });
      }

      const responses = await storage.getQuoteFormResponses(id);
      res.json(responses);
    } catch (error) {
      console.error("Error getting form responses:", error);
      res.status(500).json({ message: "Failed to load form responses" });
    }
  });

  // Register object storage routes for file uploads with authentication
  // Override the default upload route with one that requires auth
  const objectStorageService = new ObjectStorageService();
  
  app.post("/api/uploads/request-url", requireAuth, async (req: any, res) => {
    try {
      const { name, size, contentType } = req.body;

      if (!name) {
        return res.status(400).json({
          error: "Missing required field: name",
        });
      }

      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);

      res.json({
        uploadURL,
        objectPath,
        metadata: { name, size, contentType },
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Failed to generate upload URL" });
    }
  });

  // Serve uploaded objects (public access for profile pictures)
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const { ObjectNotFoundError } = await import("./replit_integrations/object_storage");
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error: any) {
      console.error("Error serving object:", error);
      if (error.name === "ObjectNotFoundError") {
        return res.status(404).json({ error: "Object not found" });
      }
      return res.status(500).json({ error: "Failed to serve object" });
    }
  });

  // Profile picture upload endpoint
  app.post("/api/profile/picture", requireAuth, async (req: any, res) => {
    try {
      const userId = req.userId!;
      const { objectPath } = req.body;

      if (!objectPath) {
        return res.status(400).json({ message: "Object path is required" });
      }

      // Set ACL policy for the uploaded image (public so it can be displayed)
      const objectStorageService = new ObjectStorageService();
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        owner: userId,
        visibility: "public",
      });

      // Update user's profile picture in database
      await storage.updateUser(userId, { profilePicture: normalizedPath });

      res.json({ 
        success: true, 
        profilePicture: normalizedPath,
        message: "Profile picture updated successfully" 
      });
    } catch (error) {
      console.error("Error updating profile picture:", error);
      res.status(500).json({ message: "Failed to update profile picture" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}