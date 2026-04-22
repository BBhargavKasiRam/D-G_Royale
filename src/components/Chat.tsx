import React, { useState, useRef, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { Message } from '../types';
import { Send } from 'lucide-react';
import { cn } from '../lib/utils';

interface ChatProps {
  socket: Socket | null;
  roomCode: string;
  messages: Message[];
}

export const Chat: React.FC<ChatProps> = ({ socket, roomCode, messages }) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;
    
    socket.emit('send_message', { roomCode, message: input.trim() });
    setInput('');
  };

  return (
    <div className="flex flex-col h-full glass shadow-xl overflow-hidden">
      <div className="p-3 bg-white/5 border-b border-white/10 text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">
        Chat & Guesses
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 p-4 overflow-y-auto flex flex-col gap-2 bg-transparent"
      >
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={cn(
              "text-xs p-2 rounded-lg break-all",
              msg.isSystem ? "text-amber-300 font-semibold text-center italic bg-white/5" : "text-white bg-white/5",
              msg.text === 'Hidden' && "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
            )}
          >
            {!msg.isSystem && (
              <span className="font-bold text-indigo-300 mr-2">{msg.sender}:</span>
            )}
            <span>
              {msg.text}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={sendMessage} className="p-3 bg-white/5 border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your guess here..."
          className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:bg-white/10 focus:border-white/30 text-xs outline-none transition-all text-white placeholder:text-white/30"
        />
        <button
          type="submit"
          className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors disabled:opacity-30"
          disabled={!input.trim()}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};
