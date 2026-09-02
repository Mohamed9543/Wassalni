// Validates req.body against a zod schema, replacing it with the parsed
// (coerced/defaulted) value. Sends a clear 400 with field-level messages
// instead of letting a malformed payload reach Mongoose and crash as a 500.
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Invalid request body",
        errors: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
