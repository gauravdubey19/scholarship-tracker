// socket.service.ts
import { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer;

export const initSocket = (socketIoInstance: SocketIOServer) => {
    io = socketIoInstance;
    io.on('connection', (socket) => {
        console.log(`Socket connected: ${socket.id}`);

        // Clients can join rooms based on their user ID for private notifications
        socket.on('join_user_room', (userId) => {
            socket.join(`user_${userId}`);
            console.log(`Socket ${socket.id} joined room user_${userId}`);
        });

        socket.on('disconnect', () => {
            console.log(`Socket disconnected: ${socket.id}`);
        });
    });
};

export const sendNotificationToUser = (userId: string, event: string, payload: any) => {
    if (io) {
        io.to(`user_${userId}`).emit(event, payload);
    }
};

export const broadcastToAll = (event: string, payload: any) => {
    if (io) {
        io.emit(event, payload);
    }
};
