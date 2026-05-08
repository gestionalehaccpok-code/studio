'use server';

import nodemailer from 'nodemailer';
import { MailSettings } from '@/lib/types';

/**
 * Server action per l'invio automatico di email OTP.
 */
export async function sendOtpEmail(config: MailSettings, to: string, code: string, type: 'contratto' | 'verbale') {
  if (!config || !config.enabled) {
    throw new Error("SMTP non configurato o disabilitato.");
  }

  if (!to || !to.includes('@')) {
    throw new Error("Indirizzo email del destinatario non valido.");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure, 
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  const subject = type === 'contratto' 
    ? "Codice Validazione Contratto - Chemichal S.p.A." 
    : "Codice Validazione Verbale - Chemichal S.p.A.";

  const text = `Gentile cliente, il codice per la validazione della sottoscrizione del ${type} è: ${code}. Comunichi questo codice al consulente per finalizzare la pratica. Cordiali saluti, Chemichal S.p.A.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <h2 style="color: #456BB8; text-transform: uppercase; font-weight: 900;">Chemichal S.p.A.</h2>
      <p style="font-size: 16px; color: #4a5568;">Gentile cliente,</p>
      <p style="font-size: 16px; color: #4a5568;">il codice per la validazione della sottoscrizione del <strong>${type}</strong> è:</p>
      <div style="background-color: #edf2f7; padding: 20px; text-align: center; border-radius: 10px; margin: 20px 0;">
        <span style="font-size: 32px; font-weight: 900; letter-spacing: 5px; color: #2d3748;">${code}</span>
      </div>
      <p style="font-size: 14px; color: #718096; font-style: italic;">Comunichi questo codice al consulente per finalizzare la pratica digitale.</p>
      <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
      <p style="font-size: 12px; color: #a0aec0; text-align: center;">Questa è una comunicazione automatica del sistema Vinsystem 2.0 AI.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Vinsystem AI - Chemichal S.p.A." <${config.user}>`,
      to,
      subject,
      text,
      html
    });
    return { success: true };
  } catch (error: any) {
    console.error("Errore invio mail SMTP OTP:", error);
    throw new Error(`Fallimento invio email OTP: ${error.message}`);
  }
}

/**
 * Invia una notifica email con il link per visualizzare un documento (Preventivo, Contratto o Verbale).
 */
export async function sendDocumentNotificationEmail(config: MailSettings, to: string, docId: string, docType: 'preventivo' | 'contratto' | 'verbale', clientName: string, baseUrl: string) {
  if (!config || !config.enabled) {
    return { success: false, message: "SMTP disabilitato" };
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  const path = docType === 'preventivo' ? 'quotes' : docType === 'contratto' ? 'contracts' : 'inspections';
  const link = `${baseUrl}/${path}?id=${docId}`;

  const subject = `Nuovo Documento Chemichal S.p.A. - ${docType.toUpperCase()} ${docId}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h2 style="color: #456BB8; text-transform: uppercase; font-weight: 900; margin: 0;">Chemichal S.p.A.</h2>
        <p style="font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 2px;">Divisione Sistemi AI</p>
      </div>
      <p style="font-size: 16px; color: #4a5568;">Gentile cliente <strong>${clientName}</strong>,</p>
      <p style="font-size: 16px; color: #4a5568;">La informiamo che è stato generato un nuovo documento relativo ai nostri servizi tecnici e consulenziali:</p>
      
      <div style="background-color: #f8fafc; padding: 20px; border-radius: 10px; margin: 20px 0; border-left: 4px solid #456BB8;">
        <p style="margin: 0; font-size: 14px; font-weight: bold; color: #64748b; text-transform: uppercase;">Tipologia Documento</p>
        <p style="margin: 5px 0 15px 0; font-size: 18px; font-weight: 900; color: #1e293b; text-transform: uppercase;">${docType}</p>
        <p style="margin: 0; font-size: 14px; font-weight: bold; color: #64748b; text-transform: uppercase;">Protocollo</p>
        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: 900; color: #456BB8;">${docId}</p>
      </div>

      <p style="font-size: 16px; color: #4a5568;">Può visualizzare l'anteprima digitale completa cliccando sul pulsante sottostante:</p>
      
      <div style="text-align: center; margin: 40px 0;">
        <a href="${link}" style="background-color: #456BB8; color: white; padding: 16px 40px; text-decoration: none; border-radius: 12px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 10px 15px -3px rgba(69, 107, 184, 0.3);">Visualizza Documento</a>
      </div>

      <p style="font-size: 12px; color: #94a3b8; font-style: italic; text-align: center;">Nota: L'accesso al documento potrebbe richiedere l'autenticazione al portale Vinsystem tramite le Sue credenziali aziendali.</p>
      
      <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
      
      <div style="text-align: center; color: #94a3b8; font-size: 11px;">
        <p style="margin: 0;">Chemichal S.p.A. - Vico III° Santa Sofia, snc - 85032 Teana (PZ)</p>
        <p style="margin: 5px 0;">Numero Verde: 800 980 404 - Email: info@chemichal.net</p>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Vinsystem AI - Chemichal S.p.A." <${config.user}>`,
      to,
      subject,
      html
    });
    return { success: true };
  } catch (error: any) {
    console.error("Errore invio mail notifica documento:", error);
    return { success: false, error: error.message };
  }
}