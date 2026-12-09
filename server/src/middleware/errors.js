export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === "23505") {
    return res.status(409).json({ success: false, message: "A record with that value already exists." });
  }
  if (error.code === "23514") {
    return res.status(400).json({ success: false, message: "One of the provided values is invalid." });
  }
  if (error.code === "22P02") {
    return res.status(400).json({ success: false, message: "An identifier provided is invalid." });
  }
  console.error(error);
  res.status(error.status ?? 500).json({
    success: false,
    message: error.status ? error.message : "An unexpected server error occurred."
  });
}
