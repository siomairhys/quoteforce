// PDF generation utility using backend API

export async function generateQuotePDF(quote: any): Promise<Blob> {
  try {
    const response = await fetch(`/api/quotes/${quote.id}/pdf`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`Failed to generate PDF: ${response.statusText}`);
    }

    return await response.blob();
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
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
