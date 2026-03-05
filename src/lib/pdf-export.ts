"use client";

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Utility per catturare un elemento del DOM e scaricarlo come PDF.
 * @param elementId L'ID dell'elemento da catturare (es. il foglio A4 della preview)
 * @param filename Il nome del file da salvare
 */
export async function downloadPdf(elementId: string, filename: string) {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Elemento con ID ${elementId} non trovato.`);
    return;
  }

  try {
    // Cattura l'elemento come canvas ad alta risoluzione
    const canvas = await html2canvas(element, {
      scale: 2, // Migliora la qualità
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
