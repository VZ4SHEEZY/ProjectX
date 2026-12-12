import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';

class SocketService {
  private socket: Socket | null = null;
  private userId: string | null = null;

  connect(userId: string) {
    if (this.socket && this.userId === userId) {
      if (!this.socket.connected) this.socket.connect();
      return;
    }

    this.disconnect();

    this.userId = userId;
    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      auth: { token: localStorage.getItem('cdToken') },
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected', reason);
      if (reason === 'io server disconnect') {
        this.socket?.connect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket error:', error);
    });

    this.socket.io.on('reconnect_attempt', (attempt) => {
      if (attempt > 1) console.log('Socket reconnect attempt', attempt);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.userId = null;
    }
  }

  joinRoom(roomId: string) {
    this.socket?.emit('join-room', roomId);
  }

  leaveRoom(roomId: string) {
    this.socket?.emit('leave-room', roomId);
  }

  setTyping(roomId: string, isTyping: boolean) {
    this.socket?.emit('typing', { roomId, isTyping });
  }

  startStream(streamData: any) {
    this.socket?.emit('stream-start', streamData);
  }

  endStream(streamId: string) {
    this.socket?.emit('stream-end', { streamId });
  }

  sendStreamMessage(streamId: string, message: string) {
    this.socket?.emit('stream-message', { streamId, message, userId: this.userId });
  }

  // Event listeners
  onComment(callback: (data: any) => void) {
    this.socket?.on('comment', callback);
  }

  onMessage(callback: (data: any) => void) {
    this.socket?.on('message', callback);
  }

  onUserTyping(callback: (data: any) => void) {
    this.socket?.on('user-typing', callback);
  }

  onStreamStarted(callback: (data: any) => void) {
    this.socket?.on('stream-started', callback);
  }

  onStreamEnded(callback: (data: any) => void) {
    this.socket?.on('stream-ended', callback);
  }

  onStreamMessage(callback: (data: any) => void) {
    this.socket?.on('stream-message', callback);
  }

  onNotification(callback: (data: any) => void) {
    this.socket?.on('notification', callback);
  }

  // Remove listeners
  offComment() {
    this.socket?.off('comment');
  }

  offMessage() {
    this.socket?.off('message');
  }

  offUserTyping() {
    this.socket?.off('user-typing');
  }

  offStreamStarted() {
    this.socket?.off('stream-started');
  }

  offStreamEnded() {
    this.socket?.off('stream-ended');
  }

  offStreamMessage() {
    this.socket?.off('stream-message');
  }

  offNotification() {
    this.socket?.off('notification');
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
export default socketService;
