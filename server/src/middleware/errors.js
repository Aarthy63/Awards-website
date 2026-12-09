export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? "record";
    return res.status(409).json({ success: false, message: `A ${field} with that value already exists.` });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: "Validation failed.", errors: error.errors });
  }
  console.error(error);
  res.status(error.status ?? 500).json({
    success: false,
    message: error.status ? error.message : "An unexpected server error occurred."
  });
}
