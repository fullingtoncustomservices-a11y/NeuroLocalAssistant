import React, { useState, useRef, useEffect } from 'react';
import './App.css';

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('mistral');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('connecting');
  const [models, setModels] = useState([]);
  const messagesEndRef = useRef(null);

  // Check backend health and get models
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const healthRes = await fetch('http://localhost:8000/api/health');
        if (healthRes.ok) {
          setStatus('ready');
          
          const modelsRes = await fetch('http://localhost:8000/api/models');
          const modelsData = await modelsRes.json();
          setModels(modelsData.models || []);
        }
      } catch (error) {
        console.error('Backend error:', error);
        setStatus('error');
        setTimeout(checkBackend, 3000);
      }
    };

    checkBackend();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || status !== 'ready') return;

    const userMsg = { role: 'user', content: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input, model: selectedModel })
      });

      const data = await response.json();
      const assistantMsg = { role: 'assistant', content: data.response, timestamp: new Date() };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMsg = { role: 'assistant', content: 'Error: Could not get response', timestamp: new Date() };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="sidebar">
        <h1>🧠 NeuroLocal</h1>
        <p>Local AI Assistant</p>
        
        <div className="status">
          Status: <span className={status}>{status}</span>
        </div>

        <div className="model-select">
          <label>Model:</label>
          <select value={selectedModel} onChange={(e) => setSelectedModel(e.target.value)}>
            {models.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        <button onClick={() => setMessages([])}>Clear Chat</button>
      </div>

      <div className="main">
        <div className="messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message ${msg.role}`}>
              <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong> {msg.content}
            </div>
          ))}
          {loading && <div className="message assistant">AI is thinking...</div>}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Type your message..."
            disabled={status !== 'ready'}
          />
          <button onClick={sendMessage} disabled={status !== 'ready' || loading}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;