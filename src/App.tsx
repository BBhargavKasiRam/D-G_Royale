import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Room, Message } from './types';
import { Home } from './components/Home';
import { Lobby } from './components/Lobby';
import { GameScreen } from './components/GameScreen';
import { nanoid } from 'nanoid';

export default function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [view, setView] = useState<'HOME' | 'LOBBY' | 'GAME'>('HOME');
  const userId = useRef(nanoid());

  useEffect(() => {
    // Connect to the server
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to server');
    });

    newSocket.on('room_created', (data: Room) => {
      setRoom(data);
      setView('LOBBY');
    });

    newSocket.on('room_update', (data: Room) => {
      setRoom(data);
      // If game has started and we are still in lobby, transition
      if (data.status !== 'LOBBY') {
        setView('GAME');
      } else {
        setView('LOBBY');
      }
    });

    newSocket.on('message', (msg: Message) => {
      setMessages(prev => [...prev, msg]);
    });

    newSocket.on('correct_guess', ({ playerName }: { playerName: string }) => {
      setMessages(prev => [...prev, {
        id: nanoid(),
        sender: 'System',
        text: `${playerName} guessed the word!`,
        isSystem: true
      }]);
    });

    newSocket.on('new_turn', ({ drawerId }: { drawerId: string }) => {
      // Clear messages on new turn? maybe just system message
      setMessages(prev => [...prev, {
        id: nanoid(),
        sender: 'System',
        text: `New turn starting...`,
        isSystem: true
      }]);
    });

    newSocket.on('turn_end', ({ word }: { word: string }) => {
      setMessages(prev => [...prev, {
        id: nanoid(),
        sender: 'System',
        text: `The word was: ${word}`,
        isSystem: true
      }]);
    });

    newSocket.on('error', ({ message }: { message: string }) => {
      alert(message);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const handleCreateRoom = (name: string) => {
    socket?.emit('create_room', { playerName: name });
  };

  const handleJoinRoom = (roomCode: string, name: string) => {
    socket?.emit('join_room', { roomCode, playerName: name });
  };

  const handleStartGame = () => {
    if (room) {
      socket?.emit('start_game', room.id);
    }
  };

  return (
    <div className="min-h-screen">
      {view === 'HOME' && <Home onCreate={handleCreateRoom} onJoin={handleJoinRoom} />}
      {view === 'LOBBY' && room && (
        <Lobby room={room} userId={socket?.id || ""} onStart={handleStartGame} />
      )}
      {view === 'GAME' && room && (
        <GameScreen 
          socket={socket} 
          room={room} 
          messages={messages} 
          userId={socket?.id || ""} 
        />
      )}
    </div>
  );
}

