"use client";

/**
 * Utility per catturare un elemento del DOM e scaricarlo come PDF.
 * Utilizza import dinamici per evitare errori durante l'SSR di Next.js.
 * @param elementId L'ID dell'elemento da catturare (es. il foglio A4 della preview)
 * @param filename Il nome del file da salvare
 */
export async function downloadPdf(elementId: string, filename: string) {
  if (typeof window === 'undefined') return;

  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Elemento con ID ${elementId} non trovato.`);
    return;
  }

  try {
    // Caricamento dinamico delle librerie solo sul client
    const { default: html2canvas } = await import('html2canvas');
    const { jsPDF } = await import('jspdf');

    // Cattura l'elemento come canvas ad alta risoluzione
    const canvas = await html2canvas(element, {
      scale: 2, // Migliora la qualità della cattura
      useCORS: true, // Necessario per le immagini esterne come i loghi
      logging: false,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const imgWidth = 210; // Larghezza A4 in mm
    const pageHeight = 297; // Altezza A4 in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    let heightLeft = imgHeight;
    let position = 0;

    // Aggiunge la prima pagina
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Gestisce eventuali pagine extra se il contenuto è lungo
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    // Salva il file
    pdf.save(filename);
  } catch (error) {
    console.error('Errore durante la generazione del PDF:', error);
  }
}
