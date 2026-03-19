import { ref, uploadBytes, getDownloadURL, deleteObject, FirebaseStorage } from "firebase/storage";

/**
 * Carica un file su Firebase Storage.
 * @param storage Istanza di FirebaseStorage
 * @param file Il file da caricare
 * @param path Il percorso di destinazione (es. 'clients/123/doc.pdf')
 * @returns L'URL pubblico del file caricato
 */
export async function uploadFileToStorage(storage: FirebaseStorage, file: File, path: string): Promise<string> {
  const storageRef = ref(storage, path);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);
  return downloadURL;
}

/**
 * Rimuove un file da Firebase Storage dato il suo URL.
 * @param storage Istanza di FirebaseStorage
 * @param url L'URL pubblico del file
 */
export async function deleteFileFromStorage(storage: FirebaseStorage, url: string): Promise<void> {
  try {
    // Non possiamo cancellare file che non sono su Firebase Storage (es. placeholder o base64 legacy)
    if (!url.includes('firebasestorage.googleapis.com')) return;
    
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (error) {
    console.error("Errore durante la cancellazione del file da Storage:", error);
  }
}
