 <div style={{ position: 'relative' }}>
  <span
    style={{ cursor: 'pointer', padding: '4px 8px' }}
    onClick={() => setMenuOpen(!menuOpen)}
    title="Menu"
  >
    ⋮
  </span>

  {menuOpen && (
    <div
      style={{
        position: 'absolute',
        top: '34px',
        right: 0,
        width: '200px',
        backgroundColor: darkMode ? '#233138' : '#FFFFFF',
        color: darkMode ? '#E9EDEF' : '#111B21',
        borderRadius: '8px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.22)',
        padding: '6px 0',
        zIndex: 1000,
        fontSize: '14.5px',
      }}
    >
      <div
        style={{ padding: '10px 16px', cursor: 'pointer' }}
        onClick={() => {
          setMenuOpen(false);
          openChat(1);
        }}
      >
        New AI Study Chat
      </div>
      <div
        style={{ padding: '10px 16px', cursor: 'pointer' }}
        onClick={() => {
          setDarkMode(!darkMode);
          setMenuOpen(false);
        }}
      >
        {darkMode ? 'Light Mode' : 'Dark Mode'}
      </div>
      <div
        style={{ padding: '10px 16px', cursor: 'pointer' }}
        onClick={() => {
          localStorage.removeItem('studyloop_chats_v1');
          setChats(DEFAULT_CHATS);
          setMenuOpen(false);
        }}
      >
        Reset Study Chats
      </div>
    </div>
  )}
</div>
