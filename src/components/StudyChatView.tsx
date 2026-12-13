import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCheck,
  Download,
  FileText,
  Layers,
  ListChecks,
  Mic,
  Moon,
  MoreVertical,
  Paperclip,
  Send,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Trophy,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type {
  ChatActionMode,
  ChatMessage,
  StudyThread,
  ThemeMode,
  UpdatesSubTab,
  UserProfile,
} from '../types/study';
import { compressStudyImage } from '../utils/imageCompress';
import { sortGroupLeaderboard } from '../utils/studyLogic';

interface StudyChatViewProps {
  activeThread: StudyThread;
  profile: UserProfile;
  isLoading: boolean;
  isOnline: boolean;
  errorMessage: string | null;
  theme: ThemeMode;
  pendingImageFile?: File | null;
  onConsumePendingImage?: () => void;
  onDismissError: () => void;
  onSendMessage: (
    text: string,
    mode: ChatActionMode,
    imageDataUrl?: string,
    groupResponderId?: string,
  ) => Promise<void>;
  onAnswerTrivia: (triviaId: string, optionIndex: number, responderId: string) => void;
  onRequestNextTrivia: () => Promise<void>;
  onClearChat: () => void;
  onOpenUpdates: (subTab: UpdatesSubTab) => void;
  onDownloadCheatSheet: () => void;
  onToggleTheme: () => void;
  onBackToInbox: () => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const SAMPLE_NOTES = `Photosynthesis converts light energy into chemical energy inside chloroplasts.
1. Light-dependent reactions occur in the thylakoid membranes, splitting water (H2O) to release oxygen (O2) and producing ATP and NADPH.
2. The Calvin Cycle occurs in the stroma, using ATP, NADPH, and CO2 (fixed by RuBisCO) to build glucose (C6H12O6).`;

export function StudyChatView({
  activeThread,
  profile,
  isLoading,
  isOnline,
  errorMessage,
  theme,
  pendingImageFile,
  onConsumePendingImage,
  onDismissError,
  onSendMessage,
  onAnswerTrivia,
  onRequestNextTrivia,
  onClearChat,
  onOpenUpdates,
  onDownloadCheatSheet,
  onToggleTheme,
  onBackToInbox,
}: StudyChatViewProps) {
  const [draft, setDraft] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [quickChipsOpen, setQuickChipsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeResponderId, setActiveResponderId] = useState<string>('member-you');

  const threadRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const threadTitle = activeThread.title;
  const avatarText = activeThread.avatarText;
  const messages = activeThread.messages;
  const isGroup = Boolean(activeThread.isGroup);
  const groupMembers = activeThread.members ?? [];
  const rankedMembers = isGroup ? sortGroupLeaderboard(groupMembers) : [];

  useEffect(() => {
    setActiveResponderId('member-you');
  }, [activeThread.id]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      if (threadRef.current) {
        threadRef.current.scrollTop = threadRef.current.scrollHeight;
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [messages.length, isLoading, threadTitle]);

  useEffect(() => {
    if (!pendingImageFile) return;
    let active = true;
    compressStudyImage(pendingImageFile)
      .then((compressed) => {
        if (!active) return;
        setAttachedImage(compressed);
        setVoiceNotice(null);
        textareaRef.current?.focus();
      })
      .catch(() => {
        if (!active) return;
        setVoiceNotice('Could not load that image. Please try another photo.');
      })
      .finally(() => {
        onConsumePendingImage?.();
      });
    return () => {
      active = false;
    };
  }, [pendingImageFile, onConsumePendingImage]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  async function triggerSend(mode: ChatActionMode) {
    const trimmed = draft.trim();
    if ((!trimmed && !attachedImage) || isLoading) return;
    const imageToSend = attachedImage ?? undefined;
    const textToSend =
      trimmed || 'Please read this photographed study page and explain the key points.';

    setDraft('');
    setAttachedImage(null);
    setQuickChipsOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSendMessage(textToSend, mode, imageToSend, isGroup ? activeResponderId : undefined);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void triggerSend('chat');
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void triggerSend('chat');
    }
  }

  function handleQuickChip(mode: 'summarize' | 'flashcards' | 'quiz') {
    setQuickChipsOpen(false);
    if (draft.trim() || attachedImage) {
      void triggerSend(mode);
      return;
    }
    const lastUserMessage = [...messages].reverse().find((m) => m.sender === 'user');
    if (lastUserMessage) {
      void onSendMessage(
        lastUserMessage.text,
        mode,
        lastUserMessage.imageDataUrl,
        isGroup ? activeResponderId : undefined,
      );
      return;
    }
    setDraft(SAMPLE_NOTES);
    textareaRef.current?.focus();
  }

  function handleQuickReplyToggle(msgText: string, mode: 'explain_simple' | 'exam_mode') {
    if (isLoading) return;
    const promptPrefix =
      mode === 'explain_simple'
        ? 'Explain Simply (like I am 12, using everyday analogies) based on this explanation:'
        : 'Exam Mode (strict, high-scoring exam answer with exact marking points) based on this explanation:';
    void onSendMessage(`${promptPrefix}\n\n${msgText}`, mode);
  }

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result.slice(0, 6000) : '';
      if (content.trim()) {
        setDraft((prev) => (prev.trim() ? `${prev.trim()}\n\n${content.trim()}` : content.trim()));
        textareaRef.current?.focus();
      }
    };
    reader.readAsText(file);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressStudyImage(file);
      setAttachedImage(compressed);
      setVoiceNotice(null);
      textareaRef.current?.focus();
    } catch {
      setVoiceNotice('Could not load that image. Please try another photo.');
    }
  }

  function handleToggleMic() {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice('Voice dictation is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    setVoiceNotice(null);
    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const transcript = event.results[i]?.[0]?.transcript;
        if (transcript) parts.push(transcript);
      }
      const spokenText = parts.join(' ').trim();
      if (spokenText) {
        setDraft((prev) => (prev.trim() ? `${prev.trim()} ${spokenText}` : spokenText));
      }
    };

    recognition.onerror = () => {
      setIsRecording(false);
      setVoiceNotice('Microphone capture stopped or permission was denied.');
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    setIsRecording(true);
    recognition.start();
  }

  function handleListenMessage(msg: ChatMessage) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceNotice('Text-to-speech playback is not supported in this browser.');
      return;
    }

    if (speakingMessageId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const textToRead = msg.triviaRound
      ? `${msg.text}. ${msg.triviaRound.question}`
      : msg.text;
    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.rate = 1.02;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    setSpeakingMessageId(msg.id);
    window.speechSynthesis.speak(utterance);
  }

  const canSend = draft.trim().length > 0 || attachedImage !== null;

  const groupShareText = isGroup
    ? `Join our ${activeThread.subject ?? threadTitle} AI Trivia Study Group on StudyLoop! Current leader: ${rankedMembers[0]?.name ?? (profile.displayName || 'You')} (${rankedMembers[0]?.points ?? 0} pts). ${
        typeof window !== 'undefined' ? window.location.origin : ''
      }`
    : '';

  const headerSubtitle = isLoading
    ? 'typing...'
    : isGroup
      ? `${activeThread.subject ?? 'Study'} · ${groupMembers.length} in group · AI Quizmaster`
      : isOnline
        ? 'online'
        : 'offline · saved chat';

  return (
    <section
      aria-label="Study Chat"
      className="relative flex h-full min-h-0 w-full flex-col bg-[#eef2f6] dark:bg-[#0f172a]"
    >
      {/* Flat 56px Conversation Header */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 bg-[#1e3a8a] px-2 text-white dark:bg-[#1e293b] sm:px-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackToInbox}
            aria-label="Back to chats"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-bold text-white">
            {isGroup ? <Users className="h-4 w-4" aria-hidden="true" /> : avatarText}
          </span>

          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-semibold leading-tight text-white">
              {threadTitle}
            </h2>
            <p className="truncate text-[11px] leading-tight text-blue-100">
              {headerSubtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onDownloadCheatSheet}
            aria-label="Cheat Sheet PDF"
            title="Cheat Sheet PDF"
            className="flex h-11 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/10"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Cheat Sheet PDF</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Chat options menu"
              aria-expanded={menuOpen}
              className="flex h-11 w-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
            >
              <MoreVertical className="h-5 w-5" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <>
                <button
                  type="button"
                  aria-label="Close chat menu"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div
                  role="menu"
                  className="absolute right-0 top-12 z-40 w-52 border border-[#e2e8f0] bg-white py-1 text-sm text-[#1e293b] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDraft(SAMPLE_NOTES);
                      setMenuOpen(false);
                      textareaRef.current?.focus();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                  >
                    <FileText className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                    <span>Paste Sample Notes</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDownloadCheatSheet();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                    <span>Cheat Sheet PDF</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4 text-[#2563eb]" aria-hidden="true" />
                    )}
                    <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onClearChat();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-rose-600 hover:bg-[#eef2f6] dark:text-rose-400 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Clear Chat</span>
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </header>

      {/* Live Study Group Leaderboard Bar */}
      {isGroup ? (
        <div
          aria-label="Live Group Leaderboard"
          className="relative z-10 flex shrink-0 flex-col gap-1.5 border-b border-[#e2e8f0] bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#1e293b] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[#1e3a8a] dark:text-blue-400">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Leaderboard:</span>
            </span>
            {rankedMembers.map((member, idx) => (
              <span
                key={`lb-${member.id}`}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs ${
                  idx === 0
                    ? 'border-[#2563eb] bg-[#dbeafe] font-semibold text-[#1e3a8a] dark:border-blue-400 dark:bg-[#1d4ed8]/30 dark:text-blue-200'
                    : 'border-[#e2e8f0] bg-[#eef2f6] text-[#1e293b] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-200'
                }`}
              >
                <span className="font-mono-tabular text-[11px] opacity-75">#{idx + 1}</span>
                <span>{member.name}</span>
                <span className="font-mono-tabular font-bold">{member.points} pts</span>
              </span>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1.5">
            {groupShareText ? (
              <a
                href={`https://wa.me/?text=${encodeURIComponent(groupShareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[30px] items-center rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-200"
              >
                Share Score
              </a>
            ) : null}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void onRequestNextTrivia()}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-[6px] bg-[#2563eb] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Next Trivia</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Wallpaper Canvas + Scrollable Message Thread */}
      <div className="relative flex min-h-0 flex-1 flex-col bg-[#eef2f6] dark:bg-[#0f172a]">
        <div
          aria-hidden="true"
          className="study-doodle-pattern pointer-events-none absolute inset-0 z-0"
        />

        <div
          ref={threadRef}
          className="relative z-10 flex-1 overflow-y-auto px-3 py-3 sm:px-5"
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-2">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              const isSpeaking = speakingMessageId === msg.id;
              const trivia = msg.triviaRound;
              const triviaAnswered = trivia?.answeredBy !== undefined;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`relative max-w-[85%] px-3 py-2 text-[14px] leading-[1.4] sm:max-w-[80%] ${
                      isUser
                        ? 'wa-bubble-out mr-1.5 bg-[#dbeafe] text-[#1e293b] dark:bg-[#1d4ed8] dark:text-white'
                        : 'wa-bubble-in ml-1.5 border border-[#e2e8f0] bg-white text-[#1e293b] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100'
                    }`}
                  >
                    {msg.senderName && isGroup ? (
                      <p
                        className={`mb-0.5 text-[11px] font-bold ${
                          isUser
                            ? 'text-[#1e3a8a] dark:text-blue-200'
                            : 'text-[#2563eb] dark:text-blue-400'
                        }`}
                      >
                        {msg.senderName}
                      </p>
                    ) : null}

                    {msg.imageDataUrl ? (
                      <div className="mb-1.5 overflow-hidden rounded-[6px] border border-black/10 dark:border-white/10">
                        <img
                          src={msg.imageDataUrl}
                          alt="Uploaded study page notes"
                          referrerPolicy="no-referrer"
                          className="max-h-56 w-full object-cover"
                        />
                      </div>
                    ) : null}

                    {/* Message Body with Inline Baseline Timestamp & Checkmarks */}
                    <div className="flow-root">
                      <span className="whitespace-pre-wrap break-words">{msg.text}</span>
                      <span
                        className={`float-right ml-2.5 mt-1 inline-flex select-none items-center gap-1 text-[11px] leading-none tabular-nums ${
                          isUser
                            ? 'text-slate-600 dark:text-blue-100/90'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {!isUser ? (
                          <button
                            type="button"
                            onClick={() => handleListenMessage(msg)}
                            aria-label={
                              isSpeaking ? 'Stop reading aloud' : 'Listen to AI response'
                            }
                            className="mr-1 inline-flex items-center gap-0.5 font-medium text-[#2563eb] hover:underline dark:text-blue-400"
                          >
                            {isSpeaking ? (
                              <>
                                <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                                <span>Listen</span>
                              </>
                            )}
                          </button>
                        ) : null}
                        <span>{msg.timestamp}</span>
                        <CheckCheck
                          className={`h-3.5 w-3.5 ${
                            msg.status === 'read'
                              ? isUser
                                ? 'text-[#2563eb] dark:text-sky-300'
                                : 'text-[#2563eb] dark:text-blue-400'
                              : 'opacity-65'
                          }`}
                          aria-label={msg.status === 'read' ? 'Read' : 'Sent'}
                        />
                      </span>
                    </div>

                    {/* Interactive Quizmaster Trivia Card inside AI Group Bubble */}
                    {!isUser && trivia ? (
                      <div className="mt-2.5 rounded-[6px] border border-[#e2e8f0] bg-[#eef2f6] p-2.5 dark:border-slate-700 dark:bg-[#0f172a]">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-[#1e3a8a] dark:text-blue-400">
                          <span>
                            Trivia Round {trivia.roundNumber} · {trivia.subject}
                          </span>
                          <span className="font-mono-tabular">+{trivia.pointsValue} pts</span>
                        </div>
                        <p className="text-[13px] font-semibold text-[#1e293b] dark:text-slate-100">
                          {trivia.question}
                        </p>
                        <div className="mt-2 grid gap-1.5">
                          {trivia.options.map((opt, optIdx) => {
                            const isPicked = trivia.selectedOptionIndex === optIdx;
                            const isCorrect = optIdx === trivia.correctIndex;
                            let btnStyle =
                              'border-[#e2e8f0] bg-white text-[#1e293b] hover:border-[#2563eb] hover:bg-[#dbeafe]/60 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100';
                            if (triviaAnswered) {
                              if (isCorrect) {
                                btnStyle =
                                  'border-[#2563eb] bg-[#dbeafe] font-semibold text-[#1e3a8a] dark:border-blue-400 dark:bg-[#1d4ed8] dark:text-white';
                              } else if (isPicked) {
                                btnStyle =
                                  'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-200';
                              } else {
                                btnStyle =
                                  'border-[#e2e8f0] bg-white/60 text-slate-400 dark:border-slate-800 dark:bg-[#1e293b]/50 dark:text-slate-500';
                              }
                            }
                            return (
                              <button
                                key={`${trivia.id}-opt-${optIdx}`}
                                type="button"
                                disabled={triviaAnswered}
                                onClick={() =>
                                  onAnswerTrivia(trivia.id, optIdx, activeResponderId)
                                }
                                className={`flex min-h-[36px] w-full items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-left text-xs transition-colors ${btnStyle}`}
                              >
                                <span className="font-mono-tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-current/25 text-[11px] font-bold">
                                  {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        {triviaAnswered ? (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-2 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
                            <span>{trivia.explanation}</span>
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => void onRequestNextTrivia()}
                              className="shrink-0 rounded-[6px] bg-[#2563eb] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
                            >
                              Next Round
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {!isUser &&
                    ((msg.generatedFlashcardsCount ?? 0) > 0 ||
                      (msg.generatedQuizCount ?? 0) > 0) ? (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#e2e8f0] pt-2 dark:border-slate-700">
                        {(msg.generatedFlashcardsCount ?? 0) > 0 ? (
                          <button
                            type="button"
                            onClick={() => onOpenUpdates('flashcards')}
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2563eb] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                          >
                            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Open {msg.generatedFlashcardsCount} Flashcards</span>
                          </button>
                        ) : null}
                        {(msg.generatedQuizCount ?? 0) > 0 ? (
                          <button
                            type="button"
                            onClick={() => onOpenUpdates('quiz')}
                            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#2563eb] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                          >
                            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Start {msg.generatedQuizCount}-Question Quiz</span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {/* Quick-Reply Toggles below AI explanation bubble */}
                  {!isUser && msg.showQuickReplies && !isGroup ? (
                    <div className="ml-1.5 mt-1 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleQuickReplyToggle(msg.text, 'explain_simple')}
                        className="rounded-full border border-[#e2e8f0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1e293b] transition-colors hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-50 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                      >
                        Explain Simply
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleQuickReplyToggle(msg.text, 'exam_mode')}
                        className="rounded-full border border-[#e2e8f0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#1e293b] transition-colors hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-50 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
                      >
                        Exam Mode
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {isLoading ? (
              <div className="flex justify-start" aria-live="polite">
                <div className="wa-bubble-in ml-1.5 border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-slate-600 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-300">
                  typing…
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Error / Voice Notice Banner */}
      {errorMessage || voiceNotice ? (
        <div
          role="alert"
          className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-t border-rose-300 bg-rose-50 px-3 py-1.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/70 dark:text-rose-200"
        >
          <span>{errorMessage || voiceNotice}</span>
          <button
            type="button"
            onClick={() => {
              onDismissError();
              setVoiceNotice(null);
            }}
            className="shrink-0 font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Bottom Input Bar Fixed to Bottom Edge */}
      <div className="relative z-20 shrink-0 bg-[#eef2f6] px-2 pb-2 pt-1.5 dark:bg-[#0f172a] sm:px-3">
        <div className="mx-auto max-w-3xl">
          {/* Group Responder Selector when friends are in a Study Group */}
          {isGroup && groupMembers.length > 1 ? (
            <div className="mb-1.5 flex items-center gap-1.5 overflow-x-auto px-1 text-[11px]">
              <span className="shrink-0 font-semibold text-slate-500 dark:text-slate-400">
                Answering as:
              </span>
              {groupMembers.map((member) => (
                <button
                  key={`resp-${member.id}`}
                  type="button"
                  onClick={() => setActiveResponderId(member.id)}
                  className={`shrink-0 rounded-[6px] px-2 py-0.5 font-semibold transition-colors ${
                    activeResponderId === member.id
                      ? 'bg-[#2563eb] text-white'
                      : 'border border-[#e2e8f0] bg-white text-[#1e293b] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200'
                  }`}
                >
                  {member.name}
                </button>
              ))}
            </div>
          ) : null}

          {attachedImage ? (
            <div className="mb-1.5 flex items-center justify-between gap-3 border border-[#e2e8f0] bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-[#1e293b]">
              <div className="flex items-center gap-2.5">
                <img
                  src={attachedImage}
                  alt="Attached page preview"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 object-cover"
                />
                <div className="text-xs">
                  <p className="font-semibold text-[#1e293b] dark:text-slate-100">
                    Study Page Photo Ready
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    Tap Send or open quick actions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached photo"
                className="flex h-8 w-8 items-center justify-center text-slate-500 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {quickChipsOpen ? (
            <div
              role="toolbar"
              aria-label="Study quick actions"
              className="mb-1.5 flex flex-wrap items-center gap-1.5 border border-[#e2e8f0] bg-white p-1.5 dark:border-slate-700 dark:bg-[#1e293b]"
            >
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleQuickChip('summarize')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] bg-[#dbeafe] px-2.5 py-1 text-xs font-semibold text-[#1e3a8a] hover:bg-blue-200 disabled:opacity-50 dark:bg-slate-800 dark:text-blue-300"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Summarize Notes</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleQuickChip('flashcards')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] bg-[#dbeafe] px-2.5 py-1 text-xs font-semibold text-[#1e3a8a] hover:bg-blue-200 disabled:opacity-50 dark:bg-slate-800 dark:text-blue-300"
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Make Flashcards</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleQuickChip('quiz')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] bg-[#dbeafe] px-2.5 py-1 text-xs font-semibold text-[#1e3a8a] hover:bg-blue-200 disabled:opacity-50 dark:bg-slate-800 dark:text-blue-300"
              >
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Quiz Me</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(SAMPLE_NOTES);
                  setQuickChipsOpen(false);
                  textareaRef.current?.focus();
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] border border-[#e2e8f0] px-2.5 py-1 text-xs font-medium text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Paste Sample Notes</span>
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Upload text study notes"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              className="hidden"
              aria-label="Snap or upload study page photo"
            />

            {/* Pill-Shaped Input (border-radius: 24px) */}
            <div className="flex min-h-[46px] flex-1 items-end rounded-[24px] border border-[#e2e8f0] bg-white px-1.5 py-1 dark:border-slate-700 dark:bg-[#1e293b]">
              <button
                type="button"
                onClick={() => setQuickChipsOpen((prev) => !prev)}
                aria-expanded={quickChipsOpen}
                aria-label="Study quick actions"
                title="Summarize Notes, Make Flashcards, Quiz Me"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                  quickChipsOpen
                    ? 'bg-[#dbeafe] text-[#2563eb] dark:bg-slate-700 dark:text-blue-400'
                    : 'text-slate-500 hover:text-[#2563eb] dark:text-slate-400 dark:hover:text-blue-400'
                }`}
              >
                <Zap className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>

              <label htmlFor="study-chat-input" className="sr-only">
                Message StudyLoop AI
              </label>
              <textarea
                id="study-chat-input"
                ref={textareaRef}
                rows={1}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  isRecording
                    ? 'Listening… speak notes'
                    : isGroup
                      ? 'Reply A–D or ask Quizmaster'
                      : 'Message'
                }
                className="max-h-[120px] min-h-[36px] w-full flex-1 resize-none bg-transparent px-1.5 py-1.5 text-[14px] text-[#1e293b] placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach text notes file"
                title="Upload .txt or .md notes"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:text-[#2563eb] dark:text-slate-400 dark:hover:text-blue-400"
              >
                <Paperclip className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                aria-label="Snap or upload page photo"
                title="Snap-a-Page (Upload photo of notes or diagram)"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:text-[#2563eb] dark:text-slate-400 dark:hover:text-blue-400"
              >
                <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>

            {/* 46px Circular #2563eb Mic Button morphing into Send Arrow when typing */}
            {canSend ? (
              <button
                type="submit"
                disabled={isLoading}
                aria-label="Send message"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleToggleMic}
                aria-pressed={isRecording}
                aria-label={isRecording ? 'Stop voice dictation' : 'Start voice note dictation'}
                title={isRecording ? 'Stop dictation' : 'Voice-note dictation'}
                className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full text-white transition-colors ${
                  isRecording
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
                }`}
              >
                {isRecording ? (
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Mic className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
