# Security Specification for Draw & Guess Royale

## Data Invariants
- A GameSession can only be created by the system or after a game finishes.
- Players cannot modify their own scores in Firestore directly (all scores are managed by the server and synced to Firestore at the end).
- Completed games are immutable.

## The "Dirty Dozen" Payloads (Denial Tests)
1. Creating a game session with a fake room code.
2. Modifying a completed game's winner.
3. Deleting other users' game history.
4. Writing to collections not defined in the blueprint.
5. Injecting a massive string into the winner field.
6. Creating a game session with a future `createdAt` date.
7. Attempting to update the `players` array without being an admin.
8. Impersonating another user in the game stats.
9. Reading all game sessions without authentication.
10. Overflowing the message system if it were Firestore-based (it's Socket-based, so this is handled in Node).
11. Attempting to "win" a game that hasn't started.
12. Modifying the `maxRounds` of a finished game.

## Firestore Rules Draft
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() { return request.auth != null; }
    function isValidId(id) { return id is string && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$'); }

    match /games/{gameId} {
      allow read: if isSignedIn();
      allow create: if isSignedIn() 
        && request.resource.data.keys().hasAll(['roomCode', 'winner', 'players', 'createdAt'])
        && request.resource.data.keys().size() == 4
        && request.resource.data.roomCode is string
        && request.resource.data.winner is string
        && request.resource.data.players is list
        && request.resource.data.createdAt is string;
      allow update, delete: if false; // Immutable history
    }
  }
}
```
