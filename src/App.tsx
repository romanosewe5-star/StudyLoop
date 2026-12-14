 import React, { useState } from 'react';

interface Message {
  id: number;
  sender: 'me' | 'them';
  text: string;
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

export default function App() {
  const [activeTab, setActiveTab] = useState<'chats' | 'flashcards' | 'quizzes'>('chats');
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [inputText, setInputText] = useState<string>('');
  const [chats, setChats] = useState<Chat[]>([
    {
      id: 1,
      name: 'AI Study Tutor',
      avatar: '🎓',
      lastMsg: 'Send me a topic, photo note, or ask for a quiz!',
      time: '12:05 PM',
      unread: 1,
      online: true,
      messages: [
        {
          id: 1,
          sender: 'them',
          text: 'Welcome to StudyLoop! Ask any question, paste notes, or type "quiz" to start.',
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
          text: '1. Olfactory (Smell)\n2. Optic (Vision)\n3. Oculomotor (Eye movement)\n4. Trochlear (Superior oblique)...',
          time: '11:30 AM',
        },
      ],
    },
    {
      id: 3,
      name: 'Daily Quiz Challenge',
      avatar: '⚡',
      lastMsg: '5/5 Streak! Ready for today’s test?',
      time: 'Yesterday',
      unread: 2,
      online: true,
      messages: [
        {
          id: 1,
          sender: 'them',
          text: 'Ready for your 5-question rapid quiz?',
          time: 'Yesterday',
        },
      ],
    },
  ]);

  const activeChat = chats.find((c) => c.id === activeChatId) || null;

  const openChat = (chatId: number) => {
    setActiveChatId(chatId);
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, unread: 0 } : c))
    );
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChat) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg: Message = {
      id: Date.now(),
      sender: 'me',
      text: inputText,
      time: now,
      status: 'read',
    };

    const replyMsg: Message = {
      id: Date.now() + 1,
      sender: 'them',
      text: `Got it! Here is a quick study breakdown for: "${inputText}". Want a 3-question quiz on this?`,
      time: now,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === activeChat.id
          ? {
              ...c,
              lastMsg: inputText,
              time: now,
              messages: [...c.messages, newMsg, replyMsg],
            }
          : c
      )
    );
    setInputText('');
  };

  return (
    <div style={styles.appShell}>
      {!activeChat ? (
        /* SINGLE-SCREEN WHATSAPP HOME */
        <div style={styles.screen}>
          <div style={styles.header}>
            <div style={styles.headerTop}>
              <span style={styles.logoText}>StudyLoop</span>
              <div style={styles.headerIcons}>
                <span style={styles.iconBtn} title="Scan Notes">📷</span>
                <span style={styles.iconBtn} title="Search">🔍</span>
                <span style={styles.iconBtn} title="Menu">⋮</span>
              </div>
            </div>

            <div style={styles.tabs}>
              <div
                style={{
                  ...styles.tab,
                  ...(activeTab === 'chats' ? styles.activeTab : {}),
                }}
                onClick={() => setActiveTab('chats')}
              >
                CHATS <span style={styles.badge}>{chats.length}</span>
              </div>
              <div
                style={{
                  ...styles.tab,
                  ...(activeTab === 'flashcards' ? styles.activeTab : {}),
                }}
                onClick={() => setActiveTab('flashcards')}
              >
                FLASHCARDS
              </div>
              <div
                style={{
                  ...styles.tab,
                  ...(activeTab === 'quizzes' ? styles.activeTab : {}),
                }}
                onClick={() => setActiveTab('quizzes')}
              >
                QUIZZES
              </div>
            </div>
          </div>

          <div style={styles.chatList}>
            {chats.map((chat) => (
              <div
                key={chat.id}
                style={styles.chatRow}
                onClick={() => openChat(chat.id)}
              >
                <div style={styles.avatar}>{chat.avatar}</div>
                <div style={styles.chatInfo}>
                  <div style={styles.chatRowTop}>
                    <span style={styles.chatName}>{chat.name}</span>
                    <span
                      style={{
                        ...styles.chatTime,
                        color: chat.unread > 0 ? '#25D366' : '#667781',
                      }}
                    >
                      {chat.time}
                    </span>
                  </div>
                  <div style={styles.chatRowBottom}>
                    <span style={styles.lastMsg}>{chat.lastMsg}</span>
                    {chat.unread > 0 && (
                      <span style={styles.unreadBadge}>{chat.unread}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            style={styles.fab}
            onClick={() => openChat(1)}
            title="New Study Chat"
          >
            💬
          </button>
        </div>
      ) : (
        /* SINGLE-SCREEN WHATSAPP CHAT VIEW */
        <div style={styles.screen}>
          <div style={styles.chatHeader}>
            <button
              style={styles.backBtn}
              onClick={() => setActiveChatId(null)}
            >
              ←
            </button>
            <div style={styles.chatAvatarSmall}>{activeChat.avatar}</div>
            <div style={styles.chatHeaderInfo}>
              <div style={styles.chatHeaderName}>{activeChat.name}</div>
              <div style={styles.chatHeaderStatus}>
                {activeChat.online ? 'online' : 'tap for study info'}
              </div>
            </div>
            <div style={styles.headerIcons}>
              <span style={styles.iconBtn}>📹</span>
              <span style={styles.iconBtn}>📞</span>
              <span style={styles.iconBtn}>⋮</span>
            </div>
          </div>

          <div style={styles.messagesArea}>
            <div style={styles.encryptionBanner}>
              🔒 Notes and study sessions are saved locally on your device.
            </div>
            {activeChat.messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  ...styles.bubbleRow,
                  justifyContent:
                    msg.sender === 'me' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    ...styles.bubble,
                    backgroundColor:
                      msg.sender === 'me' ? '#D9FDD3' : '#FFFFFF',
                  }}
                >
                  <div style={styles.msgText}>{msg.text}</div>
                  <div style={styles.msgMeta}>
                    <span>{msg.time}</span>
                    {msg.sender === 'me' && (
                      <span style={styles.blueTicks}> ✓✓</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form style={styles.inputBar} onSubmit={sendMessage}>
            <div style={styles.inputPill}>
              <span style={styles.inputIcon}>😊</span>
              <input
                style={styles.textInput}
                type="text"
                placeholder="Message"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
              <span style={styles.inputIcon}>📎</span>
              <span style={styles.inputIcon}>📷</span>
            </div>
            <button type="submit" style={styles.micSendBtn}>
              {inputText.trim() ? '➤' : '🎤'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  appShell: {
    width: '100vw',
    height: '100vh',
    margin: 0,
    padding: 0,
    backgroundColor: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  screen: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  header: {
    backgroundColor: '#008069',
    color: '#FFFFFF',
    paddingTop: '14px',
  },
  headerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 20px 14px',
  },
  logoText: {
    fontSize: '21px',
    fontWeight: 600,
    letterSpacing: '0.3px',
  },
  headerIcons: {
    display: 'flex',
    gap: '20px',
    fontSize: '19px',
    cursor: 'pointer',
  },
  iconBtn: {
    cursor: 'pointer',
  },
  tabs: {
    display: 'flex',
    justifyContent: 'space-around',
    fontSize: '13px',
    fontWeight: 600,
  },
  tab: {
    flex: 1,
    textAlign: 'center',
    padding: '12px 0',
    color: 'rgba(255,255,255,0.75)',
    cursor: 'pointer',
