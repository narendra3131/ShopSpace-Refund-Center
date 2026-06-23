import React, { useEffect, useRef, useState } from 'react';
import { Terminal, Trash2 } from 'lucide-react';

export const LogsTerminal = ({ logs, onClear }) => {
  const consoleRef = useRef(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.type !== filter) return false;
    if (search.trim() === '') return true;
    
    const searchLower = search.toLowerCase();
    return (
      log.message.toLowerCase().includes(searchLower) ||
      (log.data && JSON.stringify(log.data).toLowerCase().includes(searchLower))
    );
  });

  const getLogStyle = (type) => {
    switch (type) {
      case 'thought':
        return { color: '#64748b', prefix: 'THOUGHT 💡' };
      case 'tool_call':
        return { color: '#f59e0b', prefix: 'TOOL CALL 🛠️' };
      case 'tool_result':
        return { color: '#10b981', prefix: 'TOOL OUT ✅' };
      case 'response':
        return { color: '#a78bfa', prefix: 'AGENT RES 💬' };
      case 'error':
        return { color: '#ef4444', prefix: 'ERROR 🚨' };
      default:
        return { color: '#f8fafc', prefix: 'INFO ℹ️' };
    }
  };

  return (
    <div 
      style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        backgroundColor: 'var(--bg-terminal)', 
        overflow: 'hidden',
        height: '100%'
      }}
    >
      {/* Terminal Header */}
      <div 
        style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '12px 16px', 
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
          background: 'rgba(0, 0, 0, 0.4)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444', display: 'inline-block' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#f59e0b', display: 'inline-block' }}></span>
            <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }}></span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
            <Terminal size={14} className="text-blue" />
            <span>agent-reasoning-console v1.0.0</span>
          </div>
        </div>
        <button 
          onClick={onClear}
          style={{ 
            background: 'transparent', 
            border: 'none', 
            color: 'var(--text-muted)', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.75rem'
          }}
          title="Clear Console"
        >
          <Trash2 size={12} />
          <span>Clear</span>
        </button>
      </div>

      {/* Filter and Search Panel */}
      <div 
        style={{ 
          display: 'flex', 
          gap: '10px', 
          padding: '8px 16px', 
          borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
          background: 'rgba(0,0,0,0.2)',
          flexWrap: 'wrap'
        }}
      >
        <select 
          value={filter} 
          onChange={(e) => setFilter(e.target.value)}
          className="custom-select"
          style={{ 
            padding: '4px 8px', 
            fontSize: '0.75rem', 
            height: '28px',
            background: '#111520',
            borderColor: 'rgba(255,255,255,0.05)'
          }}
        >
          <option value="all">All Events</option>
          <option value="thought">Thoughts</option>
          <option value="tool_call">Tool Invocations</option>
          <option value="tool_result">Tool Results</option>
          <option value="response">Agent Responses</option>
          <option value="error">Errors</option>
        </select>
        <input 
          type="text" 
          placeholder="Filter logs by query..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="custom-input"
          style={{ 
            flex: 1, 
            padding: '4px 8px', 
            fontSize: '0.75rem', 
            height: '28px',
            background: 'rgba(255,255,255,0.02)',
            minWidth: '150px'
          }}
        />
      </div>

      {/* Log Output Area */}
      <div 
        ref={consoleRef}
        className="terminal-scroll"
        style={{ 
          flex: 1, 
          padding: '16px', 
          overflowY: 'auto', 
          fontFamily: 'var(--font-mono)', 
          fontSize: '0.82rem', 
          lineHeight: '1.5',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        {filteredLogs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '20px' }}>
            No logs matching criteria. Ask the agent a question to generate traces!
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const { color, prefix } = getLogStyle(log.type);
            const timeStr = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            
            return (
              <div 
                key={index} 
                className="fade-in" 
                style={{ 
                  display: 'flex', 
                  gap: '16px',
                  padding: '8px 12px',
                  borderBottom: '1px solid rgba(255,255,255,0.02)',
                  borderLeft: `3px solid ${color}`,
                  background: 'rgba(255,255,255,0.01)',
                  borderRadius: '4px',
                  alignItems: 'flex-start'
                }}
              >
                {/* Column 1: Time */}
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', width: '85px', flexShrink: 0, userSelect: 'none', paddingTop: '2px' }}>
                  {timeStr}
                </div>

                {/* Column 2: Log Type Badge */}
                <div style={{ width: '105px', flexShrink: 0, userSelect: 'none' }}>
                  <span 
                    style={{ 
                      color, 
                      backgroundColor: `${color}15`, 
                      border: `1px solid ${color}30`,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {prefix}
                  </span>
                </div>

                {/* Column 3: Message and Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: log.type === 'thought' ? 'var(--text-secondary)' : '#f8fafc', whiteSpace: 'pre-wrap', fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>
                    {log.message}
                  </div>
                  {log.data && (
                    <pre 
                      style={{ 
                        marginTop: '6px', 
                        padding: '8px 12px', 
                        background: 'rgba(0, 0, 0, 0.4)', 
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: '6px', 
                        fontSize: '0.75rem', 
                        color: '#a1a1aa',
                        overflowX: 'auto',
                        maxHeight: '200px',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
