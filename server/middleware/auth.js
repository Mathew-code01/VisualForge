import admin from "../firebaseAdmin.js";

export const checkAdmin = async (req, res, next) => {
  if (!admin.apps.length) {
    return res.status(503).json({
      success: false,
      error: "Authentication service is not configured on this server.",
    });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "Authentication token required." });
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return res.status(401).json({ success: false, error: "Authentication token required." });
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    if (decodedToken.admin === true) {
      req.user = decodedToken;
      return next();
    }

    return res.status(403).json({
      success: false,
      error: "Access denied: admin privileges required.",
    });
  } catch (err) {
    console.error("Token verification failed:", err.message);
    return res.status(401).json({
      success: false,
      error: "Session expired or invalid authentication token.",
    });
  }
};
