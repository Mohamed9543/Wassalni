import { io, Socket } from "socket.io-client";
import Constants from "expo-constants";

const socketUrl = (Constants.expoConfig?.extra?.socketUrl as string) ?? "http://localhost:5000";

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    socket = io(socketUrl, { transports: ["websocket"], autoConnect: true });
  }
  return socket;
}

export function subscribeToLine(lineId: string) {
  getSocket().emit("line:subscribe", lineId);
}

export function unsubscribeFromLine(lineId: string) {
  getSocket().emit("line:unsubscribe", lineId);
}
