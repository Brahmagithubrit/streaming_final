import React, { useEffect, useCallback, useRef, useState } from "react";
import peer from "../service/peer";
import { useSocket } from "../context/SocketProvider";
import { useNavigate } from "react-router-dom";
import "../global.css";

const RoomPage = () => {
  const socket = useSocket();
  const navigate = useNavigate();

  const [remoteSocketId, setRemoteSocketId] = useState(null);
  const [myStream, setMyStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isCall, setIsCall] = useState(false);

  const myVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const getMedia = async () => {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: true,
    });
  };

  const addTracks = (stream) => {
    stream.getTracks().forEach((track) => {
      peer.peer.addTrack(track, stream);
    });
  };

  const endCall = useCallback(() => {
    if (myStream) {
      myStream.getTracks().forEach((track) => track.stop());
    }

    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => track.stop());
    }

    if (myVideoRef.current) myVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;

    peer.peer.getSenders().forEach((sender) => {
      peer.peer.removeTrack(sender);
    });

    peer.peer.close();

    setMyStream(null);
    setRemoteStream(null);
    setIsCall(false);
    setRemoteSocketId(null);

    navigate("/");
  }, [myStream, remoteStream, navigate]);

  const handleUserJoined = useCallback(({ id }) => {
    setRemoteSocketId(id);
  }, []);

  const handleCallUser = useCallback(async () => {
    if (isCall) {
      endCall();
      return;
    }

    setIsCall(true);
    const stream = await getMedia();
    setMyStream(stream);
    addTracks(stream);

    const offer = await peer.getOffer();
    socket.emit("user:call", { to: remoteSocketId, offer });
  }, [isCall, remoteSocketId, socket, endCall]);

  const handleIncomingCall = useCallback(
    async ({ from, offer }) => {
      setRemoteSocketId(from);

      const stream = await getMedia();
      setMyStream(stream);
      addTracks(stream);

      const ans = await peer.getAnswer(offer);
      socket.emit("call:accepted", { to: from, ans });
    },
    [socket],
  );

  const handleCallAccepted = useCallback(async ({ ans }) => {
    await peer.setLocalDescription(ans);
  }, []);

  useEffect(() => {
    peer.peer.ontrack = (e) => {
      setRemoteStream(e.streams[0]);
    };

    peer.peer.onicecandidate = (e) => {
      if (e.candidate && remoteSocketId) {
        socket.emit("ice:candidate", {
          to: remoteSocketId,
          candidate: e.candidate,
        });
      }
    };
  }, [remoteSocketId, socket]);

  useEffect(() => {
    socket.on("ice:candidate", ({ candidate }) => {
      peer.peer.addIceCandidate(candidate);
    });

    return () => socket.off("ice:candidate");
  }, [socket]);

  useEffect(() => {
    if (myVideoRef.current && myStream) {
      myVideoRef.current.srcObject = myStream;
    }
  }, [myStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    socket.on("user:joined", handleUserJoined);
    socket.on("incoming:call", handleIncomingCall);
    socket.on("call:accepted", handleCallAccepted);

    return () => {
      socket.off("user:joined", handleUserJoined);
      socket.off("incoming:call", handleIncomingCall);
      socket.off("call:accepted", handleCallAccepted);
    };
  }, [socket, handleUserJoined, handleIncomingCall, handleCallAccepted]);

  return (
    <div className="video-call-container">
      <h2 className="room-title">Room</h2>

      <p className="connection-status">
        {remoteSocketId ? "User Connected" : "Waiting for user..."}
      </p>

      {remoteSocketId && (
        <button className="call-button" onClick={handleCallUser}>
          {isCall || remoteSocketId ? "X" : "CALL"}
        </button>
      )}

      <video
        ref={myVideoRef}
        className="local-video"
        autoPlay
        muted
        playsInline
      />

      <video
        ref={remoteVideoRef}
        className="remote-video"
        autoPlay
        playsInline
      />
    </div>
  );
};

export default RoomPage;
