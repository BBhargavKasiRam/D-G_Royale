import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { nanoid } from "nanoid";

const WORD_LIST = [
  "apple", "banana", "cat", "dog", "elephant", "fish", "giraffe", "house", "ice cream", "jungle",
  "kangaroo", "lion", "mountain", "ninja", "octopus", "penguin", "queen", "robot", "sunflower", "tiger",
  "umbrella", "violin", "whale", "xylophone", "yacht", "zebra", "airplane", "bicycle", "car", "diamond",
  "earth", "fire", "guitar", "helicopter", "island", "jacket", "ketchup", "ladder", "moon", "notebook",
  "ocean", "pizza", "rainbow", "spaceship", "telephone", "volcano", "window", "yo-yo", "zombie", "alien",
  "bridge", "castle", "desert", "eagle", "forest", "ghost", "hammer", "internet", "jellyfish", "king",
  "lighthouse", "mirror", "needle", "owl", "parachute", "quilt", "rocket", "skeleton", "telescope", "unicorn",
  "vampire", "wizard", "alarm", "button", "camera", "desk", "engine", "fridge", "gate", "helmet"
];

interface Player {
  id: string;
  name: string;
  score: number;
  hasGuessed: boolean;
}

interface Room {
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

const rooms: Record<string, Room> = {};
const ROUND_TIME = 80;
const SELECT_TIME = 15;
const MAX_PLAYERS = 8;

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join_room", ({ roomCode, playerName }) => {
      let room = rooms[roomCode];
      
      if (!room) {
        socket.emit("error", { message: "Room not found" });
        return;
      }

      if (room.players.length >= MAX_PLAYERS) {
        socket.emit("error", { message: "Room is full" });
        return;
      }

      const player: Player = {
        id: socket.id,
        name: playerName || "Anonymous",
        score: 0,
        hasGuessed: false
      };

      room.players.push(player);
      socket.join(roomCode);
      
      io.to(roomCode).emit("room_update", room);
      console.log(`Player ${player.name} joined room ${roomCode}`);
    });

    socket.on("create_room", ({ playerName }) => {
      const roomCode = nanoid(6).toUpperCase();
      const room: Room = {
        id: roomCode,
        players: [{
          id: socket.id,
          name: playerName || "Anonymous",
          score: 0,
          hasGuessed: false
        }],
        status: 'LOBBY',
        currentDrawerIndex: 0,
        wordChoices: [],
        currentWord: "",
        timer: 0,
        round: 1,
        maxRounds: 3
      };

      rooms[roomCode] = room;
      socket.join(roomCode);
      socket.emit("room_created", room);
      console.log(`Room ${roomCode} created by ${playerName}`);
    });

    socket.on("start_game", (roomCode) => {
      const room = rooms[roomCode];
      if (room && room.players.length >= 2) {
        startNewTurn(roomCode);
      }
    });

    socket.on("select_word", ({ roomCode, word }) => {
      const room = rooms[roomCode];
      if (room && room.status === 'SELECTING' && room.players[room.currentDrawerIndex].id === socket.id) {
        room.currentWord = word;
        room.status = 'PLAYING';
        room.timer = ROUND_TIME;
        io.to(roomCode).emit("game_start", {
          drawerId: socket.id,
          wordLength: word.length,
          timer: room.timer
        });
        io.to(roomCode).emit("room_update", room);
      }
    });

    socket.on("draw", ({ roomCode, data }) => {
      socket.to(roomCode).emit("draw_data", data);
    });

    socket.on("clear_canvas", (roomCode) => {
      socket.to(roomCode).emit("clear_canvas");
    });

    socket.on("send_message", ({ roomCode, message }) => {
      const room = rooms[roomCode];
      if (!room) return;

      const player = room.players.find(p => p.id === socket.id);
      if (!player) return;

      const isCorrect = message.toLowerCase().trim() === room.currentWord.toLowerCase() && room.status === 'PLAYING';
      const isDrawer = room.players[room.currentDrawerIndex].id === socket.id;

      if (isCorrect && !player.hasGuessed && !isDrawer) {
        player.hasGuessed = true;
        const points = Math.floor((room.timer / ROUND_TIME) * 500) + 100;
        player.score += points;
        
        // Drawer gets some points too
        room.players[room.currentDrawerIndex].score += Math.floor(points / 4);

        io.to(roomCode).emit("correct_guess", {
          playerId: socket.id,
          playerName: player.name
        });

        io.to(roomCode).emit("room_update", room);

        // Check if everyone guessed
        const guessers = room.players.filter(p => !p.hasGuessed && p.id !== room.players[room.currentDrawerIndex].id);
        if (guessers.length === 0) {
          endTurn(roomCode);
        }
      } else {
        // Broadcast message if it's not the answer (or if it's from the drawer)
        io.to(roomCode).emit("message", {
          id: nanoid(),
          sender: player.name,
          text: isCorrect && !isDrawer ? "Hidden" : message,
          isSystem: false
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      for (const roomCode in rooms) {
        const room = rooms[roomCode];
        const playerIndex = room.players.findIndex(p => p.id === socket.id);
        
        if (playerIndex !== -1) {
          room.players.splice(playerIndex, 1);
          
          if (room.players.length === 0) {
            delete rooms[roomCode];
          } else {
            // If drawer left, end turn
            if (room.currentDrawerIndex === playerIndex && room.status !== 'LOBBY') {
              endTurn(roomCode);
            } else if (room.currentDrawerIndex > playerIndex) {
              room.currentDrawerIndex--;
            }
            io.to(roomCode).emit("room_update", room);
          }
          break;
        }
      }
    });
  });

  function getRandomWords(count: number) {
    const shuffled = [...WORD_LIST].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  function startNewTurn(roomCode: string) {
    const room = rooms[roomCode];
    if (!room) return;

    room.status = 'SELECTING';
    room.timer = SELECT_TIME;
    room.wordChoices = getRandomWords(3);
    room.players.forEach(p => p.hasGuessed = false);
    room.currentWord = "";

    io.to(roomCode).emit("new_turn", {
      drawerId: room.players[room.currentDrawerIndex].id,
      wordChoices: room.wordChoices,
      timer: room.timer
    });
    io.to(roomCode).emit("room_update", room);
  }

  function endTurn(roomCode: string) {
    const room = rooms[roomCode];
    if (!room) return;

    room.status = 'ROUND_END';
    room.timer = 5;
    io.to(roomCode).emit("turn_end", { word: room.currentWord });
    io.to(roomCode).emit("room_update", room);

    // Wait 5 seconds then start next turn or end game
    setTimeout(() => {
      const nextRoom = rooms[roomCode];
      if (!nextRoom) return;

      nextRoom.currentDrawerIndex = (nextRoom.currentDrawerIndex + 1) % nextRoom.players.length;
      
      // If we've circled back to the first player, increment round
      if (nextRoom.currentDrawerIndex === 0) {
        nextRoom.round++;
      }

      if (nextRoom.round > nextRoom.maxRounds) {
        nextRoom.status = 'GAME_END';
        io.to(roomCode).emit("game_over", nextRoom.players);
        io.to(roomCode).emit("room_update", nextRoom);
      } else {
        startNewTurn(roomCode);
      }
    }, 5000);
  }

  // Timer loop
  setInterval(() => {
    for (const roomCode in rooms) {
      const room = rooms[roomCode];
      if (room.status === 'PLAYING' || room.status === 'SELECTING') {
        if (room.timer > 0) {
          room.timer--;
          if (room.timer === 0) {
            if (room.status === 'SELECTING') {
              // Auto-select first word if drawer didn't pick
              room.currentWord = room.wordChoices[0];
              room.status = 'PLAYING';
              room.timer = ROUND_TIME;
              io.to(roomCode).emit("room_update", room);
            } else {
              endTurn(roomCode);
            }
          }
          io.to(roomCode).emit("timer_update", room.timer);
        }
      }
    }
  }, 1000);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
