// Simple in-memory rate limiter
// For production, consider using Redis or a dedicated rate limiting service

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

// Clean up old entries every 10 minutes
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach((key) => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
}, 10 * 60 * 1000);

export interface RateLimitConfig {
  interval: number; // Time window in milliseconds
  uniqueTokenPerInterval: number; // Max requests per interval
}

export function rateLimit(config: RateLimitConfig) {
  return {
    check: (identifier: string): { success: boolean; remaining: number; reset: number } => {
      const now = Date.now();
      const key = identifier;

      if (!store[key] || store[key].resetTime < now) {
        store[key] = {
          count: 1,
          resetTime: now + config.interval,
        };
        return {
          success: true,
          remaining: config.uniqueTokenPerInterval - 1,
          reset: store[key].resetTime,
        };
      }

      if (store[key].count < config.uniqueTokenPerInterval) {
        store[key].count++;
        return {
          success: true,
          remaining: config.uniqueTokenPerInterval - store[key].count,
          reset: store[key].resetTime,
        };
      }

      return {
        success: false,
        remaining: 0,
        reset: store[key].resetTime,
      };
    },
  };
}

// Rate limit configurations for different endpoints
export const chatRateLimiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 20, // 20 requests per minute
});

export const documentProcessRateLimiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 5, // 5 documents per minute
});

export const documentUploadRateLimiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 10, // 10 uploads per minute
});
