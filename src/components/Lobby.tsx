import React from 'react';
import { Player, Room } from '../types';
import { Users, Play, Copy, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState } from 'react';

interface LobbyProps {
  room: Room;
  userId: string;
  onStart: () => void;
}

export const Lobby: React.FC<LobbyProps> = ({ room, userId, onStart }) => {
  const [copied, setCopied] = useState(false);
  const isHost = room.players[0]?.id === userId;

  const copyCode = () => {
    navigator.clipboard.writeText(room.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-2xl glass p-10 flex flex-col gap-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-1 text-center md:text-left">
            <h2 className="text-3xl font-black text-white font-comic tracking-tight">Game Lobby</h2>
            <div className="flex items-center gap-2 text-white/60 font-bold justify-center md:justify-start">
              <Users size={18} />
              <span>{room.players.length} / 8 Players</span>
            </div>
          </div>
          
          <div className="flex flex-col items-center md:items-end gap-2">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">Room Code</span>
            <button 
              onClick={copyCode}
              className="group flex items-center gap-3 px-6 py-3 bg-white/10 text-white border border-white/20 rounded-2xl font-black text-2xl tracking-[0.1em] hover:bg-white/20 transition-all active:scale-95"
            >
              {room.id}
              {copied ? <Check className="text-emerald-400" size={20} /> : <Copy size={20} className="text-white/40 group-hover:text-white transition-colors" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {room.players.map((player, idx) => (
            <div 
              key={player.id} 
              className={cn(
                "p-5 rounded-2xl flex items-center justify-between border",
                player.id === userId ? "bg-white/10 border-white/30" : "bg-white/5 border-white/10"
              )}
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center font-black text-white shadow-sm">
                  {player.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="font-black text-white">{player.name} {player.id === userId && "(You)"}</span>
                  {idx === 0 && <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Host</span>}
                </div>
              </div>
            </div>
          ))}
          {Array.from({ length: 8 - room.players.length }).map((_, i) => (
            <div key={i} className="p-5 rounded-2xl border border-dashed border-white/10 flex items-center justify-center">
              <span className="text-xs font-bold text-white/20 uppercase tracking-widest">Waiting...</span>
            </div>
          ))}
        </div>

        <div className="pt-4 flex flex-col gap-4">
          {isHost ? (
            <button
              onClick={onStart}
              disabled={room.players.length < 2}
              className="w-full py-5 bg-white text-indigo-900 rounded-2xl font-black text-xl shadow-xl hover:bg-white/90 transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-30 disabled:pointer-events-none"
            >
              <Play size={24} fill="currentColor" />
              START GAME
            </button>
          ) : (
            <div className="py-5 bg-white/5 text-white/50 border border-white/10 rounded-2xl font-bold text-center italic">
              Waiting for the host to start the game...
            </div>
          )}
          {room.players.length < 2 && isHost && (
            <p className="text-center text-xs font-bold text-amber-400">At least 2 players required to start!</p>
          )}
        </div>
      </div>
    </div>
  );
};
