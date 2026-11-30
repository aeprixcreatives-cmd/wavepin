import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;
let lastToken: string | null = null;

export const getSocket = (): Socket => {
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:4000";
  const token =
    typeof window !== "undefined" ? localStorage.getItem("pasahero_token") : null;

  if (!socket) {
    socket = io(wsUrl, {
      auth: token ? { token } : undefined,
      autoConnect: Boolean(token),
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
      transports: ["websocket", "polling"],
    });
    lastToken = token;

    socket.on("connect", () => {
      console.log("[PasaHero Socket] Connected with ID:", socket?.id);
    });

    socket.on("connect_error", (err) => {
      console.warn("[PasaHero Socket] Connection error:", err.message);
    });

    socket.on("disconnect", (reason) => {
      console.log("[PasaHero Socket] Disconnected:", reason);
    });
  } else if (token && token !== lastToken) {
    lastToken = token;
    socket.auth = { token };
    if (socket.connected) {
      socket.disconnect();
    }
    socket.connect();
  }

  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = null;
  }
};
