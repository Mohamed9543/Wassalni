// Registers every Mongoose model on startup. Controllers only require the
// models they call directly, but Mongoose still needs every referenced model
// (e.g. Line -> Stop via populate("stops")) registered in the process,
// regardless of which file actually requires it.
require("./User");
require("./Stop");
require("./Line");
require("./Vehicle");
require("./Report");
require("./Pricing");
require("./AuditLog");
