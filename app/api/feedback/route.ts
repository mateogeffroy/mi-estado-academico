import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import * as Sentry from '@sentry/nextjs';

export async function POST(request: Request) {
  try {
    // Se crea por request: en Workers la clave llega en runtime (secret del
    // Worker) y así el build no la necesita.
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { titulo, descripcion, userName, userEmail } = await request.json();

    const data = await resend.emails.send({
      // Resend exige que el remitente sea de un dominio verificado en su panel.
      from: 'Feedback App <noreply@miestadoacademico.com.ar>',
      to: ['mateogeffroy.dev@gmail.com'],
      subject: `Nuevo Feedback: ${titulo}`,
      html: `
        <h2>Nuevo mensaje de feedback</h2>
        <p><strong>Usuario:</strong> ${userName} (${userEmail})</p>
        <p><strong>Título:</strong> ${titulo}</p>
        <hr />
        <p><strong>Crítica/Observación:</strong></p>
        <p style="white-space: pre-wrap;">${descripcion}</p>
      `,
    });

    return NextResponse.json(data);
  } catch (error) {
    // Este catch devuelve una respuesta normal en vez de re-lanzar, así que
    // el hook onRequestError de Next.js nunca lo ve: hay que capturarlo acá.
    Sentry.captureException(error);
    return NextResponse.json({ error }, { status: 500 });
  }
}