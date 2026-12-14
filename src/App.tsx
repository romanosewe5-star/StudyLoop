 import React, { useState, useEffect, useRef } from 'react';

interface Message {
  id: number;
  sender: 'me' | 'them';
  text: string;
  image?: string;
  time: string;
  status?: 'sent' | 'read';
}

interface Chat {
  id: number;
  name: string;
  avatar: string;
  lastMsg: string;
  time: string;
  unread: number;
  online: boolean;
  messages: Message[];
}

const DEFAULT_CHATS: Chat[] = [
  {
    id: 1,
    name: 'AI Study Tutor',
    avatar: '🎓',
    lastMsg: 'Send a topic, snap notes with 📷, or ask for a quiz!',
    time: '12:05 PM',
    unread: 1,
    online: true,
    messages: [
      {
        id: 1,
        sender: 'them',
        text: 'Welcome to StudyLoop! Ask any study question, tap 📷 to scan handwritten notes, or type "quiz me" on any topic.',
        time: '12:05 PM',
      },
    ],
  },
  {
    id: 2,
    name: 'Biology & Anatomy Notes',
    avatar: '🧠',
    lastMsg: 'Cranial nerves cheat sheet saved',
    time: '11:30 AM',
    unread: 0,
    online: false,
    messages: [
      {
        id: 1,
        sender: 'me',
        text: 'Summarize the 12 cranial nerves for quick revision.',
        time: '11:28 AM',
        status: 'read',
      },
      {
        id: 2,
        sender: 'them',
        text: '1. Olfactory (I) - Smell\n2. Optic (II) - Vision\n3. Oculomotor (III) - Eye movement\n4. Trochlear (IV) - Superior oblique\n5. Trigeminal (V) - Facial sensation & chewing\n6. Abducens (VI) - Lateral eye movement',
        time: '11:30 AM',
      },
    ],
  },
  {
    id: 3,
    name: 'Daily Quiz Challenge',
    avatar: '⚡',
    lastMsg: 'Tap QUIZZES tab above to test your streak!',
    time: 'Yesterday',
    unread: 0,
    online: true,
    messages: [
      {
        id: 1,
        sender: 'them',
        text: 'Ready for a rapid test? Switch to the QUIZZES tab at the top or type a subject here!',
        time: 'Yesterday',
      },
    ],
  },
];

const FLASHCARDS = [
  { id: 1, subject: 'Neuroanatomy', q: 'Which lobe of the brain processes visual information?', a: 'Occipital Lobe (located at the back of the cerebral cortex).' },
  { id: 2, subject: 'Cell Biology', q: 'What is the primary function of mitochondria?', a: 'ATP energy production through cellular respiration.' },
  { id: 3, subject: 'Chemistry', q: 'What is Avogadro’s constant?', a: '6.022 × 10²³ particles per mole.' },
];

const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: 'Which cranial nerve controls the lateral rectus muscle of the eye?',
    options: ['Optic (II)', 'Trochlear (IV)', 'Abducens (VI)', 'Vagus (X)'],
    answer: 2,
  },
  {
    id: 2,
    question: 'Which blood vessels carry oxygenated blood away from the heart?',
    options: ['Veins', 'Arteries', 'Capillaries', 'Venules'],
    answer: 1,
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'chats' | 'flashcards' | 'quizzes'>('chats');
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [inputText, setInputText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [flippedCard, setFlippedCard] = useState<number | null>(null);
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [chats, setChats] = useState<Chat[]>(() => {
    try {
      const saved = localStorage.getItem('studyloop_chats_v1');
      return saved ? JSON.parse(saved) : DEFAULT_CHATS;
    } catch {
      return DEFAULT_CHATS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('studyloop_chats_v1', JSON.stringify(chats));
    } catch {
      // Ignore storage quota errors
    }
  }, [chats]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeChatId, isTyping]);

  const theme = {
    headerBg: darkMode ? '#202C33' : '#008069',
    appBg: darkMode ? '#111B21' : '#FFFFFF',
    chatBg: darkMode ? '#0B141A' : '#EFEAE2',
    outgoingBubble: darkMode ? '#005C4B' : '#D9FDD3',
    incomingBubble: darkMode ? '#202C33' : '#FFFFFF',
    textPrimary: darkMode ? '#E9EDEF' : '#111B21',
    textSecondary: darkMode ? '#8696A0' : '#667781',
    border: darkMode ? '#222E35' : '#F0F2F5',
    inputPillBg: darkMode ? '#2A3942' : '#FFFFFF',
    accentGreen: '#00A884',
    bannerBg: darkMode ? '#182229' : '#FFEECD',
    bannerText: darkMode ? '#FFD279' : '#54656F',
  };

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  const openChat = (chatId: number) => {
    setActiveChatId(chatId);
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c)));
  };

  const callGeminiAI = async (prompt: string, base64Image?: string): Promise<string> => {
    const apiKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      return `Study Note Breakdown for "${prompt || 'Uploaded Image'}":\n• Key Concept: Break this down into 3 core definitions.\n• Memory Hook: Link each term to a real-world example.\n• Next Step: Add VITE_GEMINI_API_KEY in Vercel Settings for live AI answers!`;
    }

    try {
      const parts: Array<Record<string, unknown>> = [
        {
          text: `You are StudyLoop, a concise, helpful WhatsApp AI study tutor. Keep answers clear, well-structured with bullet points, and easy to revise on a phone screen. User message: ${prompt || 'Summarize and explain these study notes clearly.'}`,
        },
      ];

      if (base64Image) {
        const mimeType = base64Image.split(';')[0].split(':')[1] || 'image/jpeg';
        const data = base64Image.split(',')[1];
        parts.push({ inline_data: { mime_type: mimeType, data } });
      }

      const res = await fetch(
        `https://googleapis.com{apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }] }),
        }
      );

      const json = await res.json();
      return (
        json?.candidates?.[0]?.content?.parts?.[0]?.text ||
        'I could not generate a response right now. Please try asking again.'
      );
    } catch {
      return 'Network issue reaching Gemini AI. Check your internet connection and try again.';
    }
  };

  const handleSend = async (e?: React.FormEvent, imageBase64?: string) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && !imageBase64) || !activeChat) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const sentText = inputText.trim();
    const currentChatId = activeChat.id;

    const userMsg: Message = {
      id: Date.now(),
      sender: 'me',
      text: sentText || (imageBase64 ? '📷 Photo note sent' : ''),
      image: imageBase64,
      time: now,
      status: 'read',
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChatId
          ? {
              ...c,
              lastMsg: sentText || '📷 Photo note',
              time: now,
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );

    setInputText('');
    setIsTyping(true);

    const aiReplyText = await callGeminiAI(sentText, imageBase64);
    const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const botMsg: Message = {
      id: Date.now() + 1,
      sender: 'them',
      text: aiReplyText,
      time: replyTime,
    };

    setIsTyping(false);
    setChats((prev) =>
      prev.map((c) =>
        c.id === currentChatId
          ? {
              ...c,
              lastMsg: aiReplyText.slice(0, 45) + '...',
              time: replyTime,
              messages: [...c.messages, botMsg],
            }
          : c
      )
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleSend(undefined, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Subtle WhatsApp SVG Doodle Wallpaper
  const doodleSvg = encodeURIComponent(
    `<svg xmlns="http://w3.org" width="120" height="120" viewBox="0 0 120 120" opacity="${darkMode ? '0.04' : '0.06'}"><path fill="${darkMode ? '#ffffff' : '#000000'}" d="M20 20h12v12H20zm50 10l10-10 10 10-10 10zm-40 45a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm55 5h14v10H85z"/></svg>`
  );

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        margin: 0,
        padding: 0,
        backgroundColor: theme.appBg,
        color: theme.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {!activeChat ? (
        /* HOME SCREEN */
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', position: 'relative' }}>
          {/* Top Header */}
          <div style={{ backgroundColor: theme.headerBg, color: '#FFFFFF', paddingTop: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '21px', fontWeight: 600, letterSpacing: '0.3px' }}>StudyLoop</span>
              </div>
              <div style={{ display: 'flex', gap: '18px', fontSize: '19px', alignItems: 'center' }}>
                <span
