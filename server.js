const express = require('express');

const http = require('http');

const { Server } = require('socket.io');

const path = require('path');



const app = express();



const server = http.createServer(app);



const io = new Server(server, {

    cors: { origin: '*' },

    pingTimeout: 60000,

    pingInterval: 25000

});



// Frontend: önce proje kökü (index.html ile server.js yan yana), sonra public/
app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, 'public')));



// roomId -> Set(socketId)

const rooms = {};



io.on('connection', (socket) => {

    console.log(`[+] Kullanıcı bağlandı: ${socket.id}`);



    let currentRoom = null;



    socket.on('ready', (roomId = 'default') => {

        currentRoom = roomId;



        if (!rooms[roomId]) {

            rooms[roomId] = new Set();

        }



        // Yeni kullanıcıyı mevcut kullanıcılara bildir

        rooms[roomId].forEach(existingId => {

            io.to(existingId).emit('user-connected', socket.id);

        });



        // Mevcut kullanıcıları yeni kullanıcıya gönder

        socket.emit('existing-users', Array.from(rooms[roomId]));



        rooms[roomId].add(socket.id);

        socket.join(roomId);



        io.to(roomId).emit('room-count', rooms[roomId].size);



        console.log(`[~] ${socket.id} -> Oda: "${roomId}" (${rooms[roomId].size} kişi)`);

    });



    // WebRTC signaling

    socket.on('offer', (targetId, description) => {

        socket.to(targetId).emit('offer', socket.id, description);

    });



    socket.on('answer', (targetId, description) => {

        socket.to(targetId).emit('answer', socket.id, description);

    });



    socket.on('candidate', (targetId, candidate) => {

        socket.to(targetId).emit('candidate', socket.id, candidate);

    });



    socket.on('disconnect', (reason) => {

        console.log(`[-] Kullanıcı ayrıldı: ${socket.id} (${reason})`);



        if (currentRoom && rooms[currentRoom]) {



            rooms[currentRoom].delete(socket.id);



            io.to(currentRoom).emit('user-disconnected', socket.id);

            io.to(currentRoom).emit('room-count', rooms[currentRoom].size);



            if (rooms[currentRoom].size === 0) {

                delete rooms[currentRoom];

                console.log(`[~] Oda silindi: "${currentRoom}"`);

            }

        }

    });

});



const PORT = 8080;
const HOST = '0.0.0.0'; // Bütün IP'lerden gelen istekleri kabul et

// TÜM IP'lerden erişim
server.listen(PORT, HOST, () => {
    console.log(`✅ Sunucu çalışıyor`);
    console.log(`🌍 Dışarıdan erişim: http://45.198.68.108:${PORT}`);
    console.log(`⚠️ WebRTC için HTTPS önerilir`);
});