const { z } = require("zod");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Must be a valid id");

const reportTypeEnum = z.enum([
  "delay",
  "overcrowding",
  "breakdown",
  "cleanliness",
  "driver_behavior",
  "stop_inaccessible",
  "accident",
  "other",
]);

const createReportSchema = z.object({
  line: objectId.optional(),
  vehicle: objectId.optional(),
  type: reportTypeEnum,
  description: z.string().max(1000).optional(),
  lng: z.number().min(-180).max(180).optional(),
  lat: z.number().min(-90).max(90).optional(),
});

const occupancyEnum = z.enum(["empty", "low", "medium", "high", "full"]);

const updateVehiclePositionSchema = z.object({
  lng: z.number().min(-180).max(180).optional(),
  lat: z.number().min(-90).max(90).optional(),
  heading: z.number().min(0).max(360).optional(),
  speedKmh: z.number().min(0).max(200).optional(),
  status: z.enum(["in_service", "delayed", "out_of_service"]).optional(),
  occupancy: occupancyEnum.optional(),
});

const languageEnum = z.enum(["ar", "tn", "fr", "en"]);

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(72),
  preferredLanguage: languageEnum.optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const googleAuthSchema = z.object({
  idToken: z.string().min(10),
});

const updateMeSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  preferredLanguage: languageEnum.optional(),
});

const favoriteTripSchema = z.object({
  fromStopId: objectId.optional(),
  fromLabel: z.string().max(200).optional(),
  toStopId: objectId.optional(),
  toLabel: z.string().max(200).optional(),
});

const updateFavoritesSchema = z.object({
  favoriteLines: z.array(objectId).optional(),
  favoriteStops: z.array(objectId).optional(),
  favoriteTrips: z.array(favoriteTripSchema).optional(),
});

const askAssistantSchema = z.object({
  question: z.string().min(1).max(500),
});

const localizedTextSchema = z.object({
  fr: z.string().min(1),
  ar: z.string().min(1),
  tn: z.string().optional(),
  en: z.string().optional(),
});

const lineTypeEnum = z.enum(["bus", "metro", "train"]);

const createLineSchema = z.object({
  number: z.string().min(1).max(20),
  type: lineTypeEnum,
  name: localizedTextSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  stops: z.array(objectId).optional(),
  active: z.boolean().optional(),
});

const updateLineSchema = createLineSchema.partial();

const createStopSchema = z.object({
  name: localizedTextSchema,
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  city: z.string().max(100).optional(),
});

const updateStopSchema = z.object({
  name: localizedTextSchema.optional(),
  lng: z.number().min(-180).max(180).optional(),
  lat: z.number().min(-90).max(90).optional(),
  city: z.string().max(100).optional(),
});

const createVehicleSchema = z.object({
  code: z.string().min(1).max(50),
  line: objectId,
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  status: z.enum(["in_service", "delayed", "out_of_service"]).optional(),
  occupancy: occupancyEnum.optional(),
});

const updateVehicleSchema = z.object({
  code: z.string().min(1).max(50).optional(),
  line: objectId.optional(),
  status: z.enum(["in_service", "delayed", "out_of_service"]).optional(),
  occupancy: occupancyEnum.optional(),
});

const updateReportStatusSchema = z.object({
  status: z.enum(["pending", "reviewed", "resolved"]),
});

const updateUserRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

module.exports = {
  objectId,
  reportTypeEnum,
  occupancyEnum,
  createReportSchema,
  updateVehiclePositionSchema,
  registerSchema,
  loginSchema,
  googleAuthSchema,
  updateMeSchema,
  updateFavoritesSchema,
  askAssistantSchema,
  createLineSchema,
  updateLineSchema,
  createStopSchema,
  updateStopSchema,
  createVehicleSchema,
  updateVehicleSchema,
  updateReportStatusSchema,
  updateUserRoleSchema,
};
