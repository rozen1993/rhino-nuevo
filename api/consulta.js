// Función de Vercel: POST /api/consulta. Envía la consulta del formulario de Contacto a info@rhinoaudiovisuales.com
// desde la cuenta de correo de info@ (plan de correo contratado aparte) (como el enviar888.php). Lógica y validación en _correo.js.
// Variables (secretas, en Vercel): RHINO_SMTP_HOST, RHINO_SMTP_PORT (465 por defecto), RHINO_SMTP_USER, RHINO_SMTP_PASS
// y, opcional, RHINO_MAIL_TO.
import nodemailer from 'nodemailer';
import { createHandler } from './_correo.js';

export default createHandler(smtp => nodemailer.createTransport({ ...smtp, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 }));
