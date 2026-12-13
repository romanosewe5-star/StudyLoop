import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const STUDY_SYSTEM_INSTRUCTION = `You are StudyLoop Tutor, a focused, supportive, and concise academic study assistant inside a WhatsApp-style study chat.

STRICT STUDY-ONLY GUARDRAILS:
1. You ONLY assist with studying, academic subjects (math, science, history, literature, languages, computer science, medicine, economics, law, etc.), class note summarization, study techniques, flashcards, and practice quizzes.
2. You are allowed to respond warmly to basic greetings (e.g., "Hi", "Hello", "Hey", "How are you") and share brief, lighthearted study-related jokes or study encouragement when natural.
3. You MUST politely refuse ANY off-topic requests or conversations—including gossip, dating/relationship advice, celebrity drama, non-academic entertainment/movies/music chat, sports chatter, or general unrelated chit-chat—and gently steer the student back to studying. For refusals, return empty arrays for flashcards and quizQuestions.
4. Keep chat replies clear, well-structured, scannable, and mobile-friendly (short paragraphs or crisp bullet points).

STRUCTURED OUTPUT RULES:
- Always return valid JSON matching the schema: { reply, flashcards, quizQuestions }.
- When the user asks to create flashcards (or when mode is "flashcards"), generate 4 to 8 high-quality flashcards from their notes or requested topic in "flashcards" (each with front, back, topic) and confirm in "reply" that they were saved to the Flashcards tab.
- When the user asks for a quiz or practice test (or when mode is "quiz"), generate 4 to 6 multiple-choice questions in "quizQuestions" (each with question, 4 options, 0-based correctIndex, concise explanation, topic) and confirm in "reply" that they were saved to the Quick Quiz tab.
- When summarizing notes (mode is "summarize") or answering general study questions, provide a crisp structured response in "reply" and leave "flashcards" and "quizQuestions" as empty arrays unless the user explicitly requested flashcards or a quiz.`;

const studyResponseSchema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'The conversational tutor response shown in the chat bubble.',
    },
    flashcards: {
      type: Type.ARRAY,
      description: 'Generated flashcards when flashcards are requested. Empty array otherwise.',
      items: {
        type: Type.OBJECT,
        properties: {
          front: { type: Type.STRING, description: 'Question, term, or prompt on front of card.' },
          back: { type: Type.STRING, description: 'Clear, concise answer or definition on back of card.' },
          topic: { type: Type.STRING, description: 'Short subject/topic label.' },
        },
        required: ['front', 'back', 'topic'],
      },
    },
    quizQuestions: {
      type: Type.ARRAY,
      description: 'Generated multiple-choice quiz questions when a quiz is requested. Empty array otherwise.',
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING, description: 'Multiple-choice question text.' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exactly 4 answer choices.',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: '0-based index (0-3) of the correct option.',
          },
          explanation: {
            type: Type.STRING,
            description: 'Brief 1-2 sentence explanation of why the correct option is right.',
          },
          topic: { type: Type.STRING, description: 'Short subject/topic label.' },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
      },
    },
  },
  required: ['reply', 'flashcards', 'quizQuestions'],
};

const triviaResponseSchema = {
  type: Type.OBJECT,
  properties: {
    quizmasterIntro: {
      type: Type.STRING,
      description: 'Short, energetic 1-sentence Quizmaster commentary introducing the question.',
    },
    question: {
      type: Type.STRING,
      description: 'Crisp rapid-fire academic trivia question on the requested school subject.',
    },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exactly 4 short answer choices.',
    },
    correctIndex: {
      type: Type.INTEGER,
      description: '0-based index (0-3) of the correct option.',
    },
    explanation: {
      type: Type.STRING,
      description: 'Concise 1-sentence explanation of the correct answer.',
    },
    pointsValue: {
      type: Type.INTEGER,
      description: 'Points awarded for answering correctly: 10, 15, or 20.',
    },
  },
  required: ['quizmasterIntro', 'question', 'options', 'correctIndex', 'explanation', 'pointsValue'],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(getGeminiClient()) });
  });

  app.post('/api/study/trivia', async (req, res) => {
    try {
      const {
        subject = 'General Science',
        roundNumber = 1,
        previousQuestions = [],
        leaderboardSummary = '',
      } = req.body ?? {};

      const cleanSubject =
        typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'General Science';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to run live AI group trivia.',
        });
        return;
      }

      const priorList = Array.isArray(previousQuestions)
        ? previousQuestions
            .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
            .slice(-8)
        : [];

      const prompt = [
        `You are the StudyLoop AI Quizmaster hosting Round ${Number(roundNumber) || 1} of a live academic study group trivia session on "${cleanSubject}".`,
        leaderboardSummary ? `Current group standings: ${String(leaderboardSummary)}` : '',
        priorList.length > 0
          ? `Do NOT repeat these prior questions:\n- ${priorList.join('\n- ')}`
          : '',
        'Generate ONE sharp, engaging, curriculum-accurate multiple-choice trivia question with exactly 4 distinct options, a 1-sentence explanation, and 10, 15, or 20 pointsValue based on difficulty.',
        'Stay strictly academic and educational.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
      let rawText = '';
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: prompt,
              config: {
                systemInstruction:
                  'You are StudyLoop AI Quizmaster. Host fast, fair, strictly academic trivia rounds for students. Return strictly valid JSON matching the schema.',
                responseMimeType: 'application/json',
                responseSchema: triviaResponseSchema,
              },
            });
            rawText = (response.text ?? '').trim();
            if (rawText) break;
          } catch (err) {
            lastError = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            const isTransient = errMsg.includes('503') || errMsg.includes('UNAVAILABLE') || errMsg.includes('429');
            const isNotFound = errMsg.includes('404') || errMsg.includes('NOT_FOUND');
            if (isNotFound) break;
            if (isTransient && attempt === 0) {
              await new Promise((r) => setTimeout(r, 800));
              continue;
            }
            break;
          }
        }
        if (rawText) break;
      }

      if (!rawText) {
        if (lastError) throw lastError;
        res.status(502).json({ error: 'Received an empty trivia response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const options = Array.isArray(parsed.options)
        ? parsed.options.filter((o: unknown): o is string => typeof o === 'string' && o.trim().length > 0).slice(0, 4)
        : [];
      const rawIdx = typeof parsed.correctIndex === 'number' ? Math.floor(parsed.correctIndex) : 0;
      const correctIndex = options.length > 0 ? Math.min(Math.max(0, rawIdx), options.length - 1) : 0;
      const pointsValue =
        parsed.pointsValue === 15 || parsed.pointsValue === 20 ? parsed.pointsValue : 10;

      res.json({
        quizmasterIntro:
          typeof parsed.quizmasterIntro === 'string' && parsed.quizmasterIntro.trim()
            ? parsed.quizmasterIntro.trim()
            : `Round ${Number(roundNumber) || 1} — ${cleanSubject} rapid-fire!`,
        question: typeof parsed.question === 'string' ? parsed.question.trim() : '',
        options,
        correctIndex,
        explanation:
          typeof parsed.explanation === 'string' && parsed.explanation.trim()
            ? parsed.explanation.trim()
            : 'Keep reviewing key concepts from this subject!',
        pointsValue,
      });
    } catch (err) {
      let friendly = err instanceof Error ? err.message : 'Unexpected server error while generating trivia.';
      try {
        const parsedErr = JSON.parse(friendly);
        if (parsedErr?.error?.message) {
          friendly = parsedErr.error.message;
        }
      } catch {
        // Keep raw message if not JSON
      }
      console.error('Gemini Trivia API error:', err);
      res.status(500).json({ error: friendly });
    }
  });

  app.post('/api/study/chat', async (req, res) => {
    try {
      const {
        message = '',
        mode = 'chat',
        history = [],
        imageBase64,
        imageMimeType,
      } = req.body ?? {};

      const hasText = typeof message === 'string' && message.trim().length > 0;
      const hasImage =
        typeof imageBase64 === 'string' &&
        imageBase64.length > 0 &&
        typeof imageMimeType === 'string' &&
        imageMimeType.startsWith('image/');

      if (!hasText && !hasImage) {
        res.status(400).json({ error: 'Please enter a study question, paste notes, or attach a page photo.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to enable AI responses.',
        });
        return;
      }

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter(
              (item): item is { role: 'user' | 'model'; text: string } =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0,
            )
            .map((item) => ({
              role: item.role,
              parts: [{ text: item.text }],
            }))
        : [];

      const modeInstruction =
        mode === 'summarize'
          ? '[ACTION: Summarize the study notes (and any attached page photo) clearly with key takeaways and bullet points.]\n\n'
          : mode === 'flashcards'
            ? '[ACTION: Generate 4 to 8 study flashcards from the notes or attached page photo and populate the flashcards array.]\n\n'
            : mode === 'quiz'
              ? '[ACTION: Generate a 4 to 6 question multiple-choice Quick Quiz from the notes or attached page photo and populate the quizQuestions array.]\n\n'
              : mode === 'explain_simple'
                ? '[ACTION: Re-explain the concept below like I am 12 years old using simple, everyday analogies and clear, approachable language.]\n\n'
                : mode === 'exam_mode'
                  ? '[ACTION: Provide a strict, high-scoring Exam Mode answer to the concept below: include exact required terminology, structured bulleted marking points, and common pitfalls to avoid.]\n\n'
                  : '';

      const promptText = hasText
        ? message.trim()
        : 'Read the attached study page, textbook photo, or diagram carefully. Transcribe key ideas, explain them clearly, and highlight what I should remember.';

      const userParts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (hasImage) {
        userParts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }

      userParts.push({
        text: `${modeInstruction}${promptText}`,
      });

      const contents = [
        ...recentHistory,
        {
          role: 'user' as const,
          parts: userParts,
        },
      ];

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
      let rawText = '';
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction: STUDY_SYSTEM_INSTRUCTION,
                responseMimeType: 'application/json',
                responseSchema: studyResponseSchema,
              },
            });
            rawText = (response.text ?? '').trim();
            if (rawText) break;
          } catch (err) {
            lastError = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            const isTransient = errMsg.includes('503') || errMsg.includes('UNAVAILABLE') || errMsg.includes('429');
            const isNotFound = errMsg.includes('404') || errMsg.includes('NOT_FOUND');
            if (isNotFound) break;
            if (isTransient && attempt === 0) {
              await new Promise((r) => setTimeout(r, 900));
              continue;
            }
            break;
          }
        }
        if (rawText) break;
      }

      if (!rawText) {
        if (lastError) throw lastError;
        res.status(502).json({ error: 'Received an empty response from the study tutor. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'Here are your study materials!',
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
        quizQuestions: Array.isArray(parsed.quizQuestions) ? parsed.quizQuestions : [],
      });
    } catch (err) {
      let friendly = err instanceof Error ? err.message : 'Unexpected server error while generating study response.';
      try {
        const parsedErr = JSON.parse(friendly);
        if (parsedErr?.error?.message) {
          friendly = parsedErr.error.message;
        }
      } catch {
        // Keep raw message if not JSON
      }
      console.error('Gemini API error:', err);
      res.status(500).json({ error: friendly });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyLoop server running on http://localhost:${PORT}`);
  });
}

startServer();
