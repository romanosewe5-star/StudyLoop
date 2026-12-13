import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Check,
  CheckCheck,
  Download,
  Flame,
  MessageSquarePlus,
  Moon,
  MoreVertical,
  Pin,
  Search,
  Smartphone,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { InboxTab, StudyFriend, StudyThread, ThemeMode } from '../types/study';
import { formatCountdown, isValidPhoneNumber } from '../utils/studyLogic';

interface StudyInboxSidebarProps {
  threads: StudyThread[];
  friends: StudyFriend[];
  activeThreadId: string | null;
  activeTab: InboxTab;
  theme: ThemeMode;
  streakDays: number;
  breakActive: boolean;
  breakSecondsLeft: number;
  canInstallPWA?: boolean;
  onInstallPWA?: () => void;
  onSelectTab: (tab: InboxTab) => void;
  onSelectThread: (threadId: string) => void;
  onCreateThread: (title: string) => void;
  onCreateGroupThread: (subject: string, selectedFriends: StudyFriend[]) => void;
  onAddFriend: (name: string, phoneNumber: string) => StudyFriend;
  onQuickCameraSnap: (file: File) => void;
  onToggleTheme: () => void;
  onDownloadCheatSheet: () => void;
}

const SUBJECT_PRESETS = [
  'Biology',
  'Physics',
  'Mathematics',
  'Chemistry',
  'History',
  'Computer Science',
];

export function StudyInboxSidebar({
  threads,
  friends,
  activeThreadId,
  activeTab,
  theme,
  streakDays,
  breakActive,
  breakSecondsLeft,
  canInstallPWA = false,
  onInstallPWA,
  onSelectTab,
  onSelectThread,
  onCreateThread,
  onCreateGroupThread,
  onAddFriend,
  onQuickCameraSnap,
  onToggleTheme,
  onDownloadCheatSheet,
}: StudyInboxSidebarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState('');

  // Study Group Creator state
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupSubject, setGroupSubject] = useState('Biology');
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickFriendName, setQuickFriendName] = useState('');
  const [quickFriendPhone, setQuickFriendPhone] = useState('');
  const [quickFriendError, setQuickFriendError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const filteredThreads = threads.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const lastText = t.messages[t.messages.length - 1]?.text ?? '';
    return (
      t.title.toLowerCase().includes(q) ||
      t.subtitle.toLowerCase().includes(q) ||
      lastText.toLowerCase().includes(q)
    );
  });

  function handleCameraFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onQuickCameraSnap(file);
    }
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    const title = newChatTitle.trim();
    if (!title) return;
    onCreateThread(title);
    setNewChatTitle('');
    setNewChatOpen(false);
  }

  function toggleFriendSelection(friendId: string) {
    setSelectedFriendIds((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId],
    );
  }

  function handleQuickAddFriend() {
    if (!quickFriendName.trim()) {
      setQuickFriendError("Enter friend's name.");
      return;
    }
    if (!isValidPhoneNumber(quickFriendPhone)) {
      setQuickFriendError('Enter valid phone (7–15 digits).');
      return;
    }
    setQuickFriendError(null);
    const created = onAddFriend(quickFriendName.trim(), quickFriendPhone.trim());
    setSelectedFriendIds((prev) => [...prev, created.id]);
    setQuickFriendName('');
    setQuickFriendPhone('');
    setQuickAddOpen(false);
  }

  function handleCreateGroupSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanSubject = groupSubject.trim();
    if (!cleanSubject) return;
    const picked = friends.filter((f) => selectedFriendIds.includes(f.id));
    onCreateGroupThread(cleanSubject, picked);
    setNewGroupOpen(false);
    setSelectedFriendIds([]);
  }

  const tabs: Array<{ id: InboxTab; label: string }> = [
    { id: 'chats', label: 'Chats' },
    { id: 'updates', label: 'Updates' },
    {
      id: 'games',
      label: breakActive ? `Games ${formatCountdown(breakSecondsLeft)}` : 'Games (10m)',
    },
    { id: 'contacts', label: 'Contacts' },
  ];

  const hideInboxListOnMobile = activeTab !== 'chats';

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white dark:bg-[#0f172a]">
      {/* Flat 56px Top App Bar */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between bg-[#1e3a8a] px-4 text-white dark:bg-[#1e293b]">
        {searchOpen ? (
          <div className="flex w-full items-center gap-2">
            <Search className="h-5 w-5 shrink-0 text-blue-200" aria-hidden="true" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search study chats..."
              aria-label="Search study chats"
              className="w-full bg-transparent text-sm text-white placeholder:text-blue-200/80 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-3">
              <h1 className="truncate text-[20px] font-bold leading-none tracking-tight text-white">
                StudyLoop
              </h1>
              <span
                aria-label={`Daily study streak: ${streakDays} days`}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-100 tabular-nums"
              >
                <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{streakDays}d</span>
              </span>
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search study chats"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleCameraFile}
                className="hidden"
                aria-label="Snap or upload study page photo"
              />
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                aria-label="Snap or upload study page photo"
                title="Snap or upload study page photo"
                className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Open menu"
                  aria-expanded={menuOpen}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
                >
                  <MoreVertical className="h-5 w-5" aria-hidden="true" />
                </button>

                {menuOpen ? (
                  <>
                    <button
                      type="button"
                      aria-label="Close menu"
                      onClick={() => setMenuOpen(false)}
                      className="fixed inset-0 z-30 cursor-default"
                    />
                    <div
                      role="menu"
                      className="absolute right-0 top-12 z-40 w-56 border border-[#e2e8f0] bg-white py-1 text-sm text-[#1e293b] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
                    >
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
                          setMenuOpen(false);
                          setNewGroupOpen(true);
                          setNewChatOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                      >
                        <Users className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                        <span>New Study Group</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setNewChatOpen(true);
                          setNewGroupOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                      >
                        <MessageSquarePlus className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                        <span>New Study Chat</span>
                      </button>

                      {canInstallPWA && onInstallPWA ? (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onInstallPWA();
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                        >
                          <Smartphone className="h-4 w-4 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
                          <span>Install StudyLoop Offline</span>
                        </button>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </>
        )}
      </header>

      {/* Flat 48px Attached Navigation Tabs with 3px bottom underline indicator */}
      <nav
        aria-label="Primary sections"
        className="grid h-12 shrink-0 grid-cols-4 border-b border-[#e2e8f0] bg-white dark:border-slate-800 dark:bg-[#1e293b]"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-full items-center justify-center border-b-[3px] px-1 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-[#2563eb] text-[#2563eb] dark:border-[#60a5fa] dark:text-[#60a5fa]'
                  : 'border-transparent text-slate-600 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Optional Inline New Study Chat Creator */}
      {newChatOpen ? (
        <form
          onSubmit={handleCreateSubmit}
          className="flex shrink-0 items-center gap-2 border-b border-[#e2e8f0] bg-[#eef2f6] px-4 py-2.5 dark:border-slate-800 dark:bg-[#0f172a]"
        >
          <input
            type="text"
            autoFocus
            value={newChatTitle}
            onChange={(e) => setNewChatTitle(e.target.value)}
            placeholder="Subject or topic (e.g. Calculus)"
            aria-label="New study chat topic"
            className="min-h-[38px] flex-1 border border-[#e2e8f0] bg-white px-3 py-1.5 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
          />
          <button
            type="submit"
            className="min-h-[38px] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Start
          </button>
          <button
            type="button"
            onClick={() => setNewChatOpen(false)}
            aria-label="Cancel new chat"
            className="flex h-9 w-9 items-center justify-center text-slate-500 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      ) : null}

      {/* AI Study Group Trivia Creator Panel */}
      {newGroupOpen ? (
        <form
          onSubmit={handleCreateGroupSubmit}
          aria-label="Create Study Group"
          className="shrink-0 space-y-3 border-b border-[#e2e8f0] bg-[#eef2f6] px-4 py-3 dark:border-slate-800 dark:bg-[#0f172a]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#1e3a8a] dark:text-blue-400">
              New AI Trivia Study Group
            </h2>
            <button
              type="button"
              onClick={() => setNewGroupOpen(false)}
              aria-label="Close study group creator"
              className="flex h-7 w-7 items-center justify-center text-slate-500 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label
              htmlFor="group-subject-input"
              className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400"
            >
              School Subject
            </label>
            <div className="mb-1.5 flex flex-wrap gap-1">
              {SUBJECT_PRESETS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setGroupSubject(subj)}
                  className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                    groupSubject === subj
                      ? 'bg-[#2563eb] text-white'
                      : 'border border-[#e2e8f0] bg-white text-slate-700 hover:border-[#2563eb] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
            <input
              id="group-subject-input"
              type="text"
              required
              value={groupSubject}
              onChange={(e) => setGroupSubject(e.target.value)}
              placeholder="Enter any subject (e.g. Organic Chemistry)"
              className="min-h-[36px] w-full rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Select Friends from Contacts ({selectedFriendIds.length} selected)
              </span>
              <button
                type="button"
                onClick={() => setQuickAddOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563eb] hover:underline dark:text-blue-400"
              >
                <UserPlus className="h-3 w-3" aria-hidden="true" />
                <span>Quick Add</span>
              </button>
            </div>

            {quickAddOpen ? (
              <div className="mb-2 space-y-1.5 rounded-[6px] border border-[#e2e8f0] bg-white p-2 dark:border-slate-700 dark:bg-[#1e293b]">
                {quickFriendError ? (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">{quickFriendError}</p>
                ) : null}
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={quickFriendName}
                    onChange={(e) => setQuickFriendName(e.target.value)}
                    placeholder="Friend name"
                    aria-label="Quick add friend name"
                    className="rounded-[6px] border border-[#e2e8f0] bg-[#eef2f6] px-2 py-1 text-xs text-[#1e293b] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
                  />
                  <input
                    type="tel"
                    value={quickFriendPhone}
                    onChange={(e) => setQuickFriendPhone(e.target.value)}
                    placeholder="+1 555 234 5678"
                    aria-label="Quick add friend phone"
                    className="rounded-[6px] border border-[#e2e8f0] bg-[#eef2f6] px-2 py-1 text-xs text-[#1e293b] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleQuickAddFriend}
                  className="w-full rounded-[6px] bg-[#1e3a8a] py-1 text-[11px] font-semibold text-white hover:bg-[#1e40af]"
                >
                  Save to Contacts &amp; Select
                </button>
              </div>
            ) : null}

            {friends.length === 0 ? (
              <p className="rounded-[6px] border border-dashed border-[#e2e8f0] bg-white px-2.5 py-2 text-[11px] text-slate-500 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-400">
                No contacts saved yet — use Quick Add above or start solo with StudyLoop AI Quizmaster.
              </p>
            ) : (
              <div className="max-h-28 space-y-1 overflow-y-auto rounded-[6px] border border-[#e2e8f0] bg-white p-1.5 dark:border-slate-700 dark:bg-[#1e293b]">
                {friends.map((friend) => {
                  const checked = selectedFriendIds.includes(friend.id);
                  return (
                    <label
                      key={`grp-pick-${friend.id}`}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-[4px] px-2 py-1 text-xs hover:bg-[#eef2f6] dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFriendSelection(friend.id)}
                          className="h-3.5 w-3.5 accent-[#2563eb]"
                        />
                        <span className="font-medium text-[#1e293b] dark:text-slate-100">
                          {friend.name}
                        </span>
                      </span>
                      {checked ? (
                        <Check className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                      ) : null}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[38px] w-full rounded-[8px] bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Start Trivia Study Group
          </button>
        </form>
      ) : null}

      <div
        className={`min-h-0 flex-1 overflow-y-auto ${
          hideInboxListOnMobile ? 'hidden md:block' : 'block'
        }`}
      >
        {/* Flat WhatsApp-style "New Study Group" Action Row in Chats Tab */}
        <button
          type="button"
          aria-label="New Study Group"
          onClick={() => {
            setNewGroupOpen((prev) => !prev);
            setNewChatOpen(false);
          }}
          className="flex h-[56px] w-full items-center gap-3 border-b border-[#e2e8f0] bg-white px-4 text-left transition-colors hover:bg-[#eef2f6]/70 dark:border-[#1e293b] dark:bg-[#0f172a] dark:hover:bg-[#1e293b]/70"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#1e3a8a] dark:text-blue-300">
              New Study Group
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              Pick a subject &amp; friends for live AI Quizmaster trivia
            </p>
          </div>
        </button>

        {filteredThreads.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No study chats match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <ul className="divide-y divide-[#e2e8f0] dark:divide-[#1e293b]">
            {filteredThreads.map((thread) => {
              const lastMsg = thread.messages[thread.messages.length - 1];
              const isSelected = activeThreadId === thread.id && activeTab === 'chats';
              const previewText = lastMsg
                ? lastMsg.text.replace(/\s+/g, ' ').trim()
                : thread.subtitle;
              const lastTime = lastMsg?.timestamp ?? '';

              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className={`flex h-[72px] w-full items-center gap-3 px-4 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#dbeafe]/60 dark:bg-[#1e293b]'
                        : 'bg-white hover:bg-[#eef2f6]/70 dark:bg-[#0f172a] dark:hover:bg-[#1e293b]/70'
                    }`}
                  >
                    {/* 48px Circular Avatar */}
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                        thread.pinned
                          ? 'bg-[#1e3a8a]'
                          : thread.isGroup
                            ? 'bg-[#1d4ed8]'
                            : 'bg-[#2563eb]'
                      }`}
                    >
                      {thread.isGroup ? (
                        <Users className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        thread.avatarText
                      )}
                    </span>

                    {/* Bold Name + Single-line Truncated Preview */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-[15px] font-semibold text-[#1e293b] dark:text-slate-100">
                            {thread.title}
                          </span>
                          {thread.pinned ? (
                            <Pin
                              className="h-3.5 w-3.5 shrink-0 text-[#2563eb] dark:text-blue-400"
                              aria-label="Pinned"
                            />
                          ) : null}
                          {thread.isGroup ? (
                            <span className="shrink-0 rounded-[4px] bg-[#dbeafe] px-1.5 py-0.5 text-[10px] font-bold text-[#1e3a8a] dark:bg-slate-800 dark:text-blue-300">
                              GROUP · {thread.members?.length ?? 1}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] tabular-nums ${
                            thread.unreadCount > 0
                              ? 'font-semibold text-[#2563eb] dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {lastTime}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1 text-[13px] text-slate-600 dark:text-slate-400">
                          {lastMsg?.sender === 'user' ? (
                            <CheckCheck
                              className="h-3.5 w-3.5 shrink-0 text-[#2563eb] dark:text-blue-400"
                              aria-hidden="true"
                            />
                          ) : null}
                          <span className="truncate">{previewText}</span>
                        </span>

                        {thread.unreadCount > 0 ? (
                          <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] px-1.5 text-[11px] font-bold text-white tabular-nums">
                            {thread.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 56px Floating Action Button (border-radius: 16px) in bottom-right */}
      <button
        type="button"
        onClick={() => {
          setNewChatOpen((prev) => !prev);
          setNewGroupOpen(false);
        }}
        aria-label="Start new study chat"
        title="Start new study chat"
        className={`absolute bottom-4 right-4 z-20 h-14 w-14 items-center justify-center rounded-[16px] bg-[#2563eb] text-white transition-colors hover:bg-[#1d4ed8] ${
          hideInboxListOnMobile ? 'hidden md:flex' : 'flex'
        }`}
      >
        <MessageSquarePlus className="h-6 w-6" aria-hidden="true" />
      </button>
    </div>
  );
}
