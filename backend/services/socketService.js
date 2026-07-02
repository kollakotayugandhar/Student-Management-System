let io = null;

const initSocket = (socketServer) => {
    io = socketServer;
};

const getSocket = () => io;

const emitToAdmins = (event, payload) => {
    if (io) {
        io.to("admins").emit(event, payload);
    }
};

const emitToStudent = (studentId, event, payload) => {
    if (io && studentId) {
        io.to(`student:${studentId}`).emit(event, payload);
    }
};

const emitToFaculty = (facultyId, event, payload) => {
    if (io && facultyId) {
        io.to(`faculty:${facultyId}`).emit(event, payload);
    }
};

const emitToRole = (role, event, payload) => {
    if (io && role) {
        io.to(`role:${role}`).emit(event, payload);
    }
};

module.exports = {
    emitToAdmins,
    emitToFaculty,
    emitToRole,
    emitToStudent,
    getSocket,
    initSocket
};
