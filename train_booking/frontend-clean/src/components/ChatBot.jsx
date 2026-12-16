// ChatBot.js
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import '../styles/ChatBot.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const INITIAL_MESSAGE = {
  id: 'init',
  text: "Bonjour. Posez-moi une question sur les trains, les gares, les réservations ou les tarifs.",
  sender: 'bot',
  timestamp: new Date(),
};

const QUICK_QUESTIONS = [
  { text: "Trains disponibles", icon: "fa-train" },
  { text: "Réserver un billet", icon: "fa-ticket-alt" },
  { text: "Liste des gares", icon: "fa-building" },
  { text: "Tarifs", icon: "fa-euro-sign" },
];

const ChatBot = ({ user }) => {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => {
    if (typeof window === 'undefined') return null;
    return sessionStorage.getItem('chat_session_id');
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const messageIdCounter = useRef(1);

  const nextId = useCallback(() => {
    messageIdCounter.current += 1;
    return `msg-${messageIdCounter.current}`;
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (sessionId) sessionStorage.setItem('chat_session_id', sessionId);
  }, [sessionId]);

  useEffect(() => {
    return () => abortControllerRef.current?.abort();
  }, []);

  const sendMessage = useCallback(async (overrideText) => {
    const text = (overrideText ?? inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg = { id: nextId(), text, sender: 'user', timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${API_URL}/api/chatbot/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message: text, session_id: sessionId }),
        signal: abortControllerRef.current.signal,
      });

      let data;
      try { data = await response.json(); }
      catch { throw new Error('Réponse serveur invalide'); }

      if (!response.ok) throw new Error(data.error || `Erreur ${response.status}`);
      if (data.session_id && !sessionId) setSessionId(data.session_id);

      setMessages(prev => [...prev, {
        id: nextId(),
        text: data.reply,
        sender: 'bot',
        timestamp: new Date(),
      }]);
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (process.env.NODE_ENV === 'development') console.error('Chatbot error:', error);
      setMessages(prev => [...prev, {
        id: nextId(),
        text: "Connexion impossible. Réessayez.",
        sender: 'bot',
        timestamp: new Date(),
        isError: true,
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [inputMessage, isLoading, sessionId, nextId]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleQuickQuestion = (question) => sendMessage(question);

  const formatTime = (date) =>
    date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const resetConversation = () => {
    abortControllerRef.current?.abort();
    setMessages([{ ...INITIAL_MESSAGE, id: nextId(), timestamp: new Date() }]);
    setSessionId(null);
    sessionStorage.removeItem('chat_session_id');
  };

  const quickQuestions = useMemo(() => QUICK_QUESTIONS, []);

  return (
    <>
      <button
        className={`chatbot-toggle ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(o => !o)}
        aria-label={isOpen ? "Fermer" : "Ouvrir l'assistant"}
      >
        {isOpen ? (
          <i className="fas fa-times" aria-hidden="true"></i>
        ) : (
          <i className="fas fa-comments" aria-hidden="true"></i>
        )}
      </button>

      {isOpen && (
        <div className="chatbot-container" role="dialog" aria-label="Assistant VoyageurX">
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">
                <i className="fas fa-train" aria-hidden="true"></i>
              </div>
              <div>
                <h3>VoyageurX</h3>
                <p className="chatbot-status">Assistant</p>
              </div>
            </div>
            <div className="chatbot-header-actions">
              <button
                className="chatbot-reset"
                onClick={resetConversation}
                title="Nouvelle conversation"
                aria-label="Nouvelle conversation"
              >
                <i className="fas fa-redo-alt" aria-hidden="true"></i>
              </button>
              <button
                className="chatbot-close"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer"
              >
                <i className="fas fa-times" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`message ${msg.sender === 'user' ? 'user-message' : 'bot-message'} ${msg.isError ? 'error-message' : ''}`}
              >
                {msg.sender === 'bot' && (
                  <div className="message-avatar">
                    <i className="fas fa-train" aria-hidden="true"></i>
                  </div>
                )}
                <div className="message-content">
                  <div className="message-text">{msg.text}</div>
                  <div className="message-time">{formatTime(msg.timestamp)}</div>
                </div>
                {msg.sender === 'user' && (
                  <div className="message-avatar user-avatar">
                    <i className="fas fa-user" aria-hidden="true"></i>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="message bot-message">
                <div className="message-avatar">
                  <i className="fas fa-train" aria-hidden="true"></i>
                </div>
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chatbot-quick-questions">
            {quickQuestions.map((q) => (
              <button
                key={q.text}
                className="quick-question-btn"
                onClick={() => handleQuickQuestion(q.text)}
                disabled={isLoading}
              >
                <i className={`fas ${q.icon}`} aria-hidden="true"></i>
                {q.text}
              </button>
            ))}
          </div>

          <div className="chatbot-input-area">
            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Écrire un message…"
              disabled={isLoading}
              className="chatbot-input"
              aria-label="Message"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!inputMessage.trim() || isLoading}
              className="chatbot-send-btn"
              aria-label="Envoyer"
            >
              <i className="fas fa-paper-plane" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;