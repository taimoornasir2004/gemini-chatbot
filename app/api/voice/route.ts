import { auth } from '@clerk/nextjs/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY as string);

export const runtime = 'nodejs';

// Accepts an audio blob (webm/wav) recorded in-browser, sends it to Gemini
// for transcription (Gemini supports native audio understanding).
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const formData = await req.formData();
  const audioFile = formData.get('audio') as File | null;

  if (!audioFile) {
    return new Response('No audio file provided', { status: 400 });
  }

  const arrayBuffer = await audioFile.arrayBuffer();
  const base64Audio = Buffer.from(arrayBuffer).toString('base64');

  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  try {
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: audioFile.type || 'audio/webm',
          data: base64Audio,
        },
      },
      {
  text:
    'Transcribe this audio exactly as spoken, word for word — do not summarize or answer it. ' +
    'If the speech is in Urdu or Hindi, write the transcription in Roman Urdu (Urdu words spelled ' +
    'out using English/Latin letters, e.g. "kaise ho", not Devanagari or Urdu script). ' +
    'If English is spoken, transcribe in English. Return only the transcription, nothing else.',
},
    ]);

    const transcript = result.response.text().trim();
    return Response.json({ transcript });
  } catch (err) {
    console.error('Voice transcription error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'Transcription failed' },
      { status: 500 }
    );
  }
}