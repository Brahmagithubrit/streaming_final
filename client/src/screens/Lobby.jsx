import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketProvider";           
import "../global.css" 

const LobbyScreen = () => {
  const [email, setEmail] = useState("");
  const [room, setRoom] = useState("");

  const socket = useSocket();
  const navigate = useNavigate();

  const handleSubmitForm = useCallback(
    (e) => {
      e.preventDefault();
      console.log("[LOBBY] Join clicked", email, room);

      if (!socket) {
        console.error("[LOBBY] socket not ready");
        return;
      }

      socket.emit("room:join", { email, room });
      navigate(`/room/${room}`);
    },
    [email, room, socket, navigate],
  );

  return (
    <div className="lobby-container">
      <h1 className="lobby-title">Join a Room</h1>

      <form className="lobby-form" onSubmit={handleSubmitForm}>
        <div className="input-group">
          <label className="input-label">Email</label>
          <input
            className="lobby-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            required
          />
        </div>

        <div className="input-group">
          <label className="input-label">Room ID</label>
          <input
            className="lobby-input"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="room-name-or-id"
            required
          />
        </div>

        <button className="join-button" type="submit">
          Join Room
        </button>
      </form>
    </div>
  );
};

export default LobbyScreen;
