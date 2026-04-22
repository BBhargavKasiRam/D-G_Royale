export interface Player {
  id: string;
  name: string;
  score: number;
  hasGuessed: boolean;
}

export interface Room {
  id: string;
  players: Player[];
  status: 'LOBBY' | 'SELECTING' | 'PLAYING' | 'ROUND_END' | 'GAME_END';
  currentDrawerIndex: number;
  wordChoices: string[];
  currentWord: string;
  timer: number;
  round: number;
  maxRounds: number;
}

export interface Message {
  id: string;
  sender: string;
  text: string;
  isSystem: boolean;
  color?: string;
}

export interface DrawData {
  x: number;
  y: number;
  lastX: number | null;
  lastY: number | null;
  color: string;
  size: number;
  isErasing: boolean;
}
