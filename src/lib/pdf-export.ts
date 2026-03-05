"use client";

/**
 * Utility per gestire la generazione, il download e la condivisione di PDF.
 */

async function getPdfInstance(elementId: string) {
  const element = document.getElementById(elementId);
  if (!element) throw new Error(`Elemento con ID ${elementId} non trovato.`);

  const { default: html2canvas } = await import('html2canvas');
  const { jsPDF } = await import('jspdf');

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF('p', 'mm', 'a4');
  
  const imgWidth = 210;
  const pageHeight = 297;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;
  
  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  return pdf;
}

/**
 * Genera e scarica un PDF.
 */
export async function downloadPdf(elementId: string, filename: string) {
  if (typeof window === 'undefined') return;
  try {
    const pdf = await getPdfInstance(elementId);
    pdf.save(filename);
  } catch (error) {
    console.error('Errore durante il download del PDF:', error);
  }
}

/**
 * Tenta di condividere il PDF tramite il menu di sistema (permette allegati su dispositivi supportati).
 * Ritorna true se la condivisione è avvenuta con successo.
 */
export async function sharePdf(elementId: string, filename: string, title: string, text: string) {
  if (typeof window === 'undefined' || !navigator.share) return false;

  try {
    const pdf = await getPdfInstance(elementId);
    const blob = pdf.output('blob');
    const file = new File([blob], filename, { type: 'application/pdf' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: title,
        text: text,
      });
      return true;
    }
  } catch (error) {
    console.error('Errore durante la condivisione del PDF:', error);
  }
  return false;
}
