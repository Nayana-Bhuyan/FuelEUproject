/**
 * Request logging middleware
 * Logs all incoming HTTP requests with method, path, status code, and response time
 */
export const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log request start
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  
  // Override res.end to log response
  const originalEnd = res.end;
  res.end = function(chunk, encoding) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const statusColor = statusCode >= 500 ? '\x1b[31m' : // red for 5xx
                        statusCode >= 400 ? '\x1b[33m' : // yellow for 4xx
                        statusCode >= 300 ? '\x1b[36m' : // cyan for 3xx
                        '\x1b[32m'; // green for 2xx
    const resetColor = '\x1b[0m';
    
    console.log(
      `${statusColor}[${new Date().toISOString()}] ${req.method} ${req.path} - ${statusCode}${resetColor} (${duration}ms)`
    );
    
    // Call original end method
    originalEnd.call(this, chunk, encoding);
  };
  
  next();
};

