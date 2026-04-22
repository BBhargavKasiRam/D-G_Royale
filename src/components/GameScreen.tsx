import React from 'react';
import { Socket } from 'socket.io-client';
import { Room, Message, Player } from '../types';
import { DrawingBoard } from './DrawingBoard';
import { Chat } from './Chat';
import { Scoreboard } from './Scoreboard';
import { Timer, Hash, Hash as HashIcon, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GameScreenProps {
  socket: Socket | null;
  room: Room;
  messages: Message[];
  userId: string;
}

export const GameScreen: React.FC<GameScreenProps> = ({ socket, room, messages, userId }) => {
  const isDrawer = room.players[room.currentDrawerIndex]?.id === userId;
  const currentDrawer = room.players[room.currentDrawerIndex];

  const selectWord = (word: string) => {
    socket?.emit('select_word', { roomCode: room.id, word });
  };

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-6 gap-3 max-w-[1240px] mx-auto h-screen overflow-hidden">
      {/* Header */}
      <header className="glass h-[70px] flex items-center justify-between px-6 shadow-lg flex-shrink-0">
        <div className="flex items-center gap-6">
          <div className="timer-ring">
            {room.timer}
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Round</span>
            <span className="text-xs font-bold text-white/70">{room.round} / {room.maxRounds}</span>
          </div>
        </div>

        <div className="flex-1 flex justify-center">
          {room.status === 'PLAYING' ? (
            <div className="word-box flex gap-2">
              {(isDrawer ? room.currentWord : "_ ".repeat(room.currentWord.length).trim()).split("").map((char, i) => (
                <span key={i} className="text-white">
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-indigo-300 font-bold animate-pulse tracking-widest uppercase text-xs">Waiting for selection...</span>
          )}
        </div>

        <div className="text-right">
          <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest leading-none">Room Code</div>
          <div className="font-bold text-indigo-300 tracking-widest">{room.id}</div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[200px_1fr_280px] gap-3 min-h-0">
        {/* Left: Scoreboard */}
        <aside className="min-h-0">
          <Scoreboard players={room.players} currentDrawerId={currentDrawer?.id} />
        </aside>

        {/* Center: Canvas Area */}
        <main className="relative flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden min-h-0">
          <div className="flex-1 flex items-center justify-center p-4">
            <DrawingBoard socket={socket} roomCode={room.id} isDrawer={isDrawer} />
          </div>

          <AnimatePresence>
            {room.status === 'SELECTING' && isDrawer && (
              <motion.div
                initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
                animate={{ opacity: 1, backdropFilter: "blur(12px)" }}
                exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-indigo-900/60"
              >
                <div className="bg-white p-8 rounded-3xl shadow-2xl space-y-6 text-center max-w-sm border border-white/20">
                  <h3 className="text-2xl font-black text-slate-900 font-comic">Choose a word!</h3>
                  <div className="flex flex-col gap-3">
                    {room.wordChoices.map(word => (
                      <button
                        key={word}
                        onClick={() => selectWord(word)}
                        className="py-4 bg-slate-100 hover:bg-indigo-600 hover:text-white text-lg font-bold rounded-2xl transition-all border-b-4 border-slate-200 active:border-b-0 active:translate-y-1 text-slate-800"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {room.status === 'SELECTING' && !isDrawer && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/60 backdrop-blur-md"
              >
                <div className="text-center text-white space-y-4">
                  <div className="animate-spin-slow inline-block p-6 rounded-full border-4 border-white/10 border-t-white">
                    <Timer size={48} />
                  </div>
                  <h3 className="text-2xl font-black uppercase tracking-widest">{currentDrawer?.name} is choosing...</h3>
                </div>
              </motion.div>
            )}

            {room.status === 'ROUND_END' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-50 flex justify-center px-4"
              >
                <div className="glass bg-white/90 p-8 rounded-3xl shadow-2xl border-2 border-indigo-600 text-center space-y-2 transform -rotate-1">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em]">The word was</span>
                  <h3 className="text-4xl font-black text-slate-900 uppercase font-comic">{room.currentWord}</h3>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Right: Chat */}
        <aside className="min-h-0">
          <Chat socket={socket} roomCode={room.id} messages={messages} />
        </aside>
      </div>

      {/* Game Over Modal handled in App or here? The original had it here. */}
      <AnimatePresence>
        {room.status === 'GAME_END' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1e1b4b]/95 backdrop-blur-xl p-6"
          >
            <div className="glass p-10 rounded-[2.5rem] shadow-2xl text-center space-y-8 max-w-lg w-full">
              <div className="space-y-2">
                <Trophy className="mx-auto text-amber-400" size={64} />
                <h2 className="text-4xl font-black text-white font-comic tracking-tight uppercase">Game Over!</h2>
              </div>
              
              <div className="space-y-3">
                {[...room.players].sort((a,b) => b.score - a.score).map((p, i) => (
                  <div key={p.id} className={cn(
                    "flex items-center justify-between p-4 rounded-2xl border",
                    i === 0 ? "bg-amber-400/20 border-amber-400/30 text-amber-400" : "bg-white/5 border-white/10 text-white"
                  )}>
                    <div className="flex items-center gap-4">
                      <span className="text-xl font-black opacity-40">#{i+1}</span>
                      <span className="text-lg font-bold">{p.name}</span>
                    </div>
                    <span className="text-xl font-black">{p.score}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => window.location.reload()}
                className="w-full py-5 bg-white text-indigo-900 rounded-2xl font-black text-xl hover:bg-white/90 transition-all shadow-xl active:scale-95"
              >
                PLAY AGAIN
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
