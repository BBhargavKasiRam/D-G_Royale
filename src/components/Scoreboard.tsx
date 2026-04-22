import React from 'react';
import { Player } from '../types';
import { Award, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface ScoreboardProps {
  players: Player[];
  currentDrawerId?: string;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({ players, currentDrawerId }) => {
  return (
    <div className="flex flex-col gap-2 p-4 glass h-full overflow-y-auto shadow-xl">
      <div className="flex items-center gap-2 mb-2 text-[10px] font-bold text-white/40 uppercase tracking-[0.2em]">
        <Award size={18} className="text-amber-400" />
        Scoreboard
      </div>
      
      <div className="flex flex-col gap-2">
        {[...players].sort((a, b) => b.score - a.score).map((player, index) => {
          const isDrawer = player.id === currentDrawerId;
          return (
            <motion.div
              layout
              key={player.id}
              className={cn(
                "p-3 rounded-xl border flex items-center justify-between transition-all",
                isDrawer ? "bg-white/10 border-white/30" : "bg-white/5 border-white/10",
                player.hasGuessed && !isDrawer && "bg-emerald-500/20 border-emerald-500/30"
              )}
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-white/30 w-4">#{index + 1}</span>
                <div className="flex flex-col">
                  <span className={cn("text-sm font-bold", isDrawer ? "text-indigo-300" : "text-white")}>
                    {player.name}
                    {isDrawer && <span className="ml-2 text-[10px] bg-indigo-500/30 text-indigo-300 px-1.5 py-0.5 rounded uppercase font-black">Drawing</span>}
                  </span>
                  <span className="text-xs text-white/50">{player.score} pts</span>
                </div>
              </div>
              
              {player.hasGuessed && !isDrawer && (
                <CheckCircle2 size={18} className="text-emerald-400" />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
