// PDF generation utility for QUOTES - Server-side PDFKit
export async function generateQuotePDF(quote: any): Promise<Blob> {
  // Check if quote has been saved
  if (!quote.id) {
    throw new Error('Please save the quote before generating PDF');
  }

  try {
    const response = await fetch(`/api/quotes/${quote.id}/pdf`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to generate PDF' }));
      throw new Error(error.message || 'Failed to generate PDF');
    }

    return await response.blob();
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}

// PDF generation utility for PROPOSALS - Server-side PDFKit (same as quotes)
export async function generateProposalPDF(proposal: any): Promise<Blob> {
  // Check if proposal has been saved
  if (!proposal.id) {
    throw new Error('Please save the proposal before generating PDF');
  }

  try {
    const response = await fetch(`/api/proposals/${proposal.id}/pdf`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Failed to generate PDF' }));
      throw new Error(error.message || 'Failed to generate PDF');
    }

    return await response.blob();
  } catch (error) {
    console.error('Error generating proposal PDF:', error);
    throw error;
  }
}

// Helper function to download a blob as a file
export function downloadPDF(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
