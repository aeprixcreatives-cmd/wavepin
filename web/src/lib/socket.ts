import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:5000";
    socket = io(wsUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("[PasaHero Socket] Connected with ID:", socket?.id);
    });

    socket.on("connect_error", (err) => {
      console.warn("[PasaHero Socket] Connection error:", err.message);
    });

    socket.on("disconnect", (reason) => {
      console.log("[PasaHero Socket] Disconnected:", reason);
    });
  }

  return socket;
};
