 import React, { useState } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('chats');
  const [activeChat, setActiveChat] = useState(null);
  const [inputText, setInputText] = useState('');
  const [chats, setChats] = useState([
    {
      id: 1,
      name: 'AI Study Tutor',
      avatar: '🎓',
      lastMsg: 'Send me a topic, photo note, or ask for a quiz!',
      time: '12:05 PM',
      unread: 1,
      online: true,
      messages: [
        { id: 1, sender: 'them', text: 'Welcome to StudyLoop! Ask any question, paste notes, or type "quiz" to start.', time: '12:05 PM' }
      ]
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
        { id: 1, sender: 'me', text: 'Summarize the 12 cranial nerves for quick revision.', time: '11:28 AM', status: 'read' },
        { id: 2, sender: 'them', text: '1. Olfactory (Smell)\n2. Optic (Vision)\n3. Oculomotor (Eye movement)...', time: '11:30 AM' }
      ]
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
        { id: 1, sender: 'them', text: 'Ready for your 5-question rapid quiz?', time: 'Yesterday' }
      ]
    }
  ]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChat) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg = { id: Date.now(), sender: 'me', text: inputText, time: now, status: 'read' };

    const updatedChats = chats.map((c) => {
      if (c.id === activeChat.id) {
        const reply = {
          id: Date.now() + 1,
          sender: 'them',
          text: `Got it! Here is a quick study breakdown for: "${inputText}". Want a 3-question quiz on this?`,
          time: now
        };
        const updated = { ...c, lastMsg: inputText, time: now, messages: [...c.messages, newMsg, reply] };
        setActiveChat(updated);
        return updated;
      }
      return c;
    });

    setChats(updatedChats);
    setInputText('');
  };

  return (
    <div style={styles.appShell}>
      {!activeChat ? (
        /* MAIN WHATSAPP HOME SCREEN */
        <div style={styles.screen}>
          {/* Top WhatsApp Green Header */}
          <div style={styles.header}>
            <div style={styles.headerTop}>
              <span style={styles.logoText}>StudyLoop</span>
              <div style={styles.headerIcons}>
                <span style={styles.iconBtn} title="Scan Notes">📷</span>
                <span style={styles.iconBtn} title="Search">🔍</span>
                <span style={styles.iconBtn} title="Menu">⋮</span>
              </div>
            </div>

            {/* WhatsApp Tabs */}
            <div style={styles.tabs}>
              <div
                style={{ ...styles.tab, ...(activeTab === 'chats' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('chats')}
              >
                CHATS <span style={styles.badge}>3</span>
              </div>
              <div
                style={{ ...styles.tab, ...(activeTab === 'updates' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('updates')}
              >
                FLASHCARDS
              </div>
              <div
                style={{ ...styles.tab, ...(activeTab === 'calls' ? styles.activeTab : {}) }}
                onClick={() => setActiveTab('calls')}
              >
                QUIZZES
              </div>
            </div>
          </div>

          {/* Chat List */}
          <div style={styles.chatList}>
            {chats.map((chat) => (
              <div key={chat.id} style={styles.chatRow} onClick={() => setActiveChat(chat)}>
                <div style={styles.avatar}>{chat.avatar}</div>
                <div style={styles.chatInfo}>
                  <div style={styles.chatRowTop}>
                    <span style={styles.chatName}>{chat.name}</span>
                    <span style={{ ...styles.chatTime, color: chat.unread ? '#25D366' : '#667781' }}>
                      {chat.time}
                    </span>
                  </div>
                  <div style={styles.chatRowBottom}>
                    <span style={styles.lastMsg}>{chat.lastMsg}</span>
                    {chat.unread > 0 && <span style={styles.unreadBadge}>{chat.unread}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Floating New Chat Button */}
          <button
            style={styles.fab}
            onClick={() => setActiveChat(chats[0])}
            title="New Study Chat"
          >
            💬
          </button>
        </div>
      ) : (
        /* WHATSAPP CHAT CONVERSATION SCREEN */
        <div style={styles.screen}>
          {/* Chat Header */}
          <div style={styles.chatHeader}>
            <button style={styles.backBtn} onClick={() => setActiveChat(null)}>←</button>
            <div style={styles.chatAvatarSmall}>{activeChat.avatar}</div>
            <div style={styles.chatHeaderInfo}>
              <div style={styles.chatHeaderName}>{activeChat.name}</div>
              <div style={styles.chatHeaderStatus}>{activeChat.online ? 'online' : 'tap for study info'}</div>
            </div>
            <div style={styles.headerIcons}>
              <span style={styles.iconBtn}>📹</span>
              <span style={styles.iconBtn}>📞</span>
              <span style={styles.iconBtn}>⋮</span>
            </div>
          </div>

          {/* Wallpaper & Message Bubbles */}
          <div style={styles.messagesArea}>
            <div style={styles.encryptionBanner}>
              🔒 Notes and study sessions are saved locally on your device.
            </div>
            {activeChat.messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  ...styles.bubbleRow,
                  justifyContent: msg.sender === 'me' ? 'flex-end' : 'flex-start'
                }}
              >
                <div
                  style={{
                    ...styles.bubble,
                    backgroundColor: msg.sender === 'me' ? '#D9FDD3' : '#FFFFFF'
                  }}
                >
                  <div style={styles.msgText}>{msg.text}</div>
                  <div style={styles.msgMeta}>
                    <span>{msg.time}</span>
                    {msg.sender === 'me' && <span style={styles.blueTicks}> ✓✓</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* WhatsApp Bottom Input Bar */}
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

const styles = {
  appShell: {
    maxWidth: '480px',
    margin: '0 auto',
    height: '100vh',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 0 15px rgba(0,0,0,0.1)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
  },
  screen: { display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' },
  header: { backgroundColor: '#008069', color: '#FFFFFF', paddingTop: '12px' },
  headerTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px 12px' },
  logoText: { fontSize: '20px', fontWeight: '600', letterSpacing: '0.3px' },
  headerIcons: { display: 'flex', gap: '16px', fontSize: '18px', cursor: 'pointer' },
  iconBtn: { cursor: 'pointer' },
  tabs: { display: 'flex', justifyContent: 'space-around', fontSize: '13px', fontWeight: '600' },
  tab: { flex: 1, textAlign: 'center', padding: '12px 0', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', borderBottom: '3px solid transparent' },
  activeTab: { color: '#FFFFFF', borderBottom: '3px solid #FFFFFF' },
  badge: { backgroundColor: '#FFFFFF', color: '#008069', borderRadius: '10px', padding: '1px 6px', fontSize: '11px', marginLeft: '4px' },
  chatList: { flex: 1, overflowY: 'auto', backgroundColor: '#FFFFFF' },
  chatRow: { display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #F0F2F5', cursor: 'pointer' },
  avatar: { width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#DFE5E7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginRight: '14px' },
  chatInfo: { flex: 1, minWidth: 0 },
  chatRowTop: { display: 'flex', justifyContent: 'space-between', marginBottom: '4px' },
  chatName: { fontWeight: '600', fontSize: '16px', color: '#111B21' },
  chatTime: { fontSize: '12px' },
  chatRowBottom: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  lastMsg: { fontSize: '14px', color: '#667781', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '85%' },
  unreadBadge: { backgroundColor: '#25D366', color: '#FFFFFF', borderRadius: '50%', minWidth: '20px', height: '20px', fontSize: '11px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center' },
