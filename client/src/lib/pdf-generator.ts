// PDF generation utility - Backend only (PDFKit)
export async function generateQuotePDF(quote: any): Promise<Blob> {
  try {
    const response = await fetch(`/api/quotes/${quote.id}/pdf`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error('Failed to generate PDF');
    }

    return await response.blob();
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}
