import { io } from 'socket.io-client';

let socket = null;

/**
 * One shared Socket.IO connection. In dev, Vite proxies /socket.io to the API
 * on port 4000. Set VITE_API_ORIGIN when the API lives on another host.
 */
export function getSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_API_ORIGIN || window.location.origin, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1500,
      reconnectionDelayMax: 8000,
    });
  }
  return socket;
}
