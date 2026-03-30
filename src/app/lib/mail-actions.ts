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

  // Creazione del trasporatore SMTP
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure, // true per 465, false per altri
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      // Necessario per alcuni server che hanno certificati non standard o autoproclamati
      rejectUnauthorized: false
    }
  });

  const subject = type === 'contratto' 
    ? "Codice Validazione Contratto - Chemichal S.p.A." 
    : "Codice Validazione Verbale - Chemichal S.p.A.";

  const text = `Gentile cliente, il codice per la validazione della sottoscrizione del ${type} è: ${code}. Comunichi questo codice al consulente per finalizzare la pratica. Cordiali saluti, Chemichal S.p.A.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded: 10px;">
      <h2 style="color: #456BB8; text-transform: uppercase; font-weight: 900;">Chemichal S.p.A.</h2>
      <p style="font-size: 16px; color: #4a5568;">Gentile cliente,</p>
      <p style="font-size: 16px; color: #4a5568;">il codice per la validazione della sottoscrizione del <strong>${type}</strong> è:</p>
      <div style="background-color: #edf2f7; padding: 20px; text-align: center; border-radius: 10px; margin: 20px 0;">
        <span style="font-size: 32px; font-weight: 900; letter-spacing: 5px; color: #2d3748;">${code}</span>
      </div>
      <p style="font-size: 14px; color: #718096; italic: true;">Comunichi questo codice al consulente per finalizzare la pratica digitale.</p>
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
    console.error("Errore invio mail SMTP:", error);
    throw new Error(`Fallimento invio email: ${error.message}`);
  }
}
