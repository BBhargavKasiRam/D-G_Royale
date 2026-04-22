import React, { useState } from 'react';
import { Pencil, Gamepad2, Users } from 'lucide-react';

interface HomeProps {
  onJoin: (roomCode: string, name: string) => void;
  onCreate: (name: string) => void;
}

export const Home: React.FC<HomeProps> = ({ onJoin, onCreate }) => {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md glass p-8 space-y-8 transform transition-all hover:scale-[1.01] shadow-2xl">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-white/10 text-white rounded-2xl mb-2">
            <Pencil size={32} />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight font-comic">Draw & Guess</h1>
          <p className="text-white/60 text-sm">Multiplayer fun with friends</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/50 uppercase tracking-wider ml-1">Your Nickname</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. MasterPainter"
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:bg-white/10 focus:border-white/30 text-lg font-bold outline-none transition-all placeholder:text-white/20 text-white"
              maxLength={12}
            />
          </div>

          <div className="pt-4 space-y-4">
            <button
              onClick={() => onCreate(name)}
              disabled={!name.trim()}
              className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-lg shadow-lg hover:bg-indigo-500 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-30 disabled:pointer-events-none"
            >
              <Gamepad2 size={24} />
              CREATE ROOM
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
              <div className="relative flex justify-center text-xs uppercase font-bold"><span className="bg-[#1e1b4b] px-4 text-white/40">or join existing</span></div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                className="flex-1 px-4 py-4 bg-white/5 border border-white/10 rounded-2xl focus:bg-white/10 focus:border-white/30 text-center font-black tracking-widest outline-none transition-all text-white placeholder:text-white/20"
                maxLength={6}
              />
              <button
                onClick={() => onJoin(roomCode, name)}
                disabled={!name.trim() || roomCode.length < 6}
                className="px-6 bg-white text-indigo-900 rounded-2xl font-black shadow-lg hover:bg-white/90 transition-all disabled:opacity-30 disabled:pointer-events-none"
              >
                JOIN
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-8 pt-4">
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 bg-white/5 text-emerald-400 rounded-xl flex items-center justify-center"><Users size={20} /></div>
            <span className="text-[10px] font-bold text-white/40 uppercase">2-8 Players</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-10 h-10 bg-white/5 text-amber-400 rounded-xl flex items-center justify-center"><Pencil size={20} /></div>
            <span className="text-[10px] font-bold text-white/40 uppercase">Real-time</span>
          </div>
        </div>
      </div>
    </div>
  );
};
