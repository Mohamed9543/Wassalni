function registerVehicleSocket(io) {
  io.on("connection", (socket) => {
    socket.on("line:subscribe", (lineId) => {
      if (lineId) socket.join(`line:${lineId}`);
    });

    socket.on("line:unsubscribe", (lineId) => {
      if (lineId) socket.leave(`line:${lineId}`);
    });

    socket.on("disconnect", () => {
      // no-op, socket.io cleans up rooms automatically
    });
  });
}

module.exports = registerVehicleSocket;
