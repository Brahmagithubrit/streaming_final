const http = require("http");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 8000;

const server = http.createServer();

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  console.log("[BACKEND] connected:", socket.id);

  socket.onAny((event, ...args) => {
    console.log("[BACKEND EVENT]", event, args);
  });

  socket.on("room:join", ({ room, email }) => {
    socket.join(room);

    socket.to(room).emit("user:joined", {
      id: socket.id,
      email,
    });

    socket.emit("room:joined", { room });
  });

  socket.on("user:call", ({ to, offer }) => {
    io.to(to).emit("incoming:call", {
      from: socket.id,
      offer,
    });
  });

  socket.on("call:accepted", ({ to, ans }) => {
    io.to(to).emit("call:accepted", {
      from: socket.id,
      ans,
    });
  });

  socket.on("ice:candidate", ({ to, candidate }) => {
    io.to(to).emit("ice:candidate", { candidate });
  });

  socket.on("disconnect", () => {
    console.log("[BACKEND] disconnected:", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`[BACKEND] listening on port ${PORT}`);
});
