export const rateLimit = ({ windowMs, max }) => {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return next(
        new Error("Too many requests", {
          cause: {
            status: 429,
            code: "TOO_MANY_REQUESTS",
          },
        }),
      );
    }

    record.count += 1;
    hits.set(key, record);
    return next();
  };
};