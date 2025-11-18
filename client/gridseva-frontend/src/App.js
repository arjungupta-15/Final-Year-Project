import React, {useState, useEffect, useRef} from 'react';
import './App.css';

const API = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

function App() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState('session-' + Date.now());
  const [showForm, setShowForm] = useState(false);
  const [ticket, setTicket] = useState({subject: '', description: '', userEmail: '', userPhone: ''});
  const endRef = useRef(null);

  useEffect(() => {
    setMsgs([{role: 'bot', content: '👋 Hi! I am GridSeva AI. How can I help?'}]);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [msgs]);

  const send = async () => {
    if (!input.trim()) return;
    setMsgs(m => [...m, {role: 'user', content: input}]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/chat/message`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message: input, sessionId})
      });
      const data = await res.json();
      
      setMsgs(m => [...m, {
        role: 'bot',
        content: data.response,
        solution: data.solutionSteps
      }]);
      
      if (!data.autoResolvable) {
        setTimeout(() => {
          setMsgs(m => [...m, {
            role: 'bot',
            content: '🎫 Create ticket?',
            showBtn: true
          }]);
        }, 1000);
      }
    } catch (e) {
      setMsgs(m => [...m, {role: 'bot', content: '❌ Error'}]);
    }
    setLoading(false);
  };

  const createTicket = async () => {
    if (!ticket.subject || !ticket.description) return alert('Fill all fields');
    setLoading(true);
    
    try {
      const res = await fetch(`${API}/tickets`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ title: ticket.subject, description: ticket.description, category: 'other', priority: 'medium', userId: 'user-' + Date.now(), userEmail: ticket.userEmail, userPhone: ticket.userPhone, source: 'Chatbot' })
      });
      const data = await res.json();
      
      if (data.success) {
        setMsgs(m => [...m, {
          role: 'bot',
          content: `✅ Ticket created!\n🎫 ID: ${data.ticket.id}\n👥 Team: ${data.ticket.assignedTeam || 'IT Support'}`
        }]);
        setShowForm(false);
        setTicket({subject: '', description: '', userEmail: '', userPhone: ''});
        window.dispatchEvent(new CustomEvent('tickets-updated'));
        try {
          const bc = new BroadcastChannel('helpdesk-events');
          bc.postMessage('tickets-updated');
          if (window.parent && typeof window.parent.postMessage === 'function') {
            window.parent.postMessage({ type: 'tickets-updated' }, '*');
          }
          if (window.opener && typeof window.opener.postMessage === 'function') {
            window.opener.postMessage({ type: 'tickets-updated' }, '*');
          }
        } catch {}
      }
    } catch (e) {
      alert('Failed');
    }
    setLoading(false);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>⚡ GridSeva</h1>
        <p>AI-Powered IT Support</p>
      </div>
      
      <div className="chat">
        <div className="messages">
          {msgs.map((m, i) => (
            <div key={i} className={'msg ' + m.role}>
              <div className="bubble">
                {m.content}
                {m.solution && m.solution.length > 0 && (
                  <div className="solution">
                    <strong>📋 Steps:</strong>
                    <ol>{m.solution.map((s, j) => <li key={j}>{s}</li>)}</ol>
                  </div>
                )}
                {m.showBtn && <button onClick={() => setShowForm(true)}>Create Ticket</button>}
              </div>
            </div>
          ))}
          {loading && <div className="msg bot"><div className="bubble">...</div></div>}
          <div ref={endRef} />
        </div>

        {showForm ? (
          <div className="form">
            <h3>Create Ticket</h3>
            <input placeholder="Email" value={ticket.userEmail} 
              onChange={e => setTicket({...ticket, userEmail: e.target.value})} />
            <input placeholder="Phone (+countrycode)" value={ticket.userPhone}
              onChange={e => setTicket({...ticket, userPhone: e.target.value})} />
            <input placeholder="Subject" value={ticket.subject}
              onChange={e => setTicket({...ticket, subject: e.target.value})} />
            <textarea placeholder="Description" value={ticket.description}
              onChange={e => setTicket({...ticket, description: e.target.value})} />
            <div>
              <button onClick={createTicket}>Submit</button>
              <button onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="input">
            <textarea value={input} onChange={e => setInput(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
              placeholder="Type message..." />
            <button onClick={send} disabled={loading}>📤</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;