// Función de Vercel: POST /api/consulta. Envía la consulta del formulario de Contacto a info@rhinoaudiovisuales.com
// desde la cuenta de correo de info@ (plan de correo contratado aparte) (como el enviar888.php). Lógica, validación y protecciones en _correo.js.
// Variables (secretas, en Vercel): RHINO_SMTP_HOST, RHINO_SMTP_PORT (465 por defecto), RHINO_SMTP_USER, RHINO_SMTP_PASS
// y, opcionales, RHINO_MAIL_TO, RHINO_MAIL_FROM (remitente) y RHINO_MAIL_COPIA (copia oculta a otro correo, 06-12-2026).
import nodemailer from 'nodemailer';
import { createHandler } from './_correo.js';

export default createHandler(smtp => nodemailer.createTransport({ ...smtp, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 }));
