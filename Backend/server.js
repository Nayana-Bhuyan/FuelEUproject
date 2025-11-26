import express from 'express';
import cors from 'cors';
import { initDatabase } from './config/database.js';
import routeRoutes from './routes/routeRoutes.js';
import comparisonRoutes from './routes/comparisonRoutes.js';
import complianceRoutes from './routes/complianceRoutes.js';
import bankingRoutes from './routes/bankingRoutes.js';
import poolRoutes from './routes/poolRoutes.js';
import shipRoutes from './routes/shipRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/logger.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Create data directory if it doesn't exist
const dataDir = join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger); // Request logging middleware

// Health check endpoint
app.get('/health', (req, res) => {
  console.log('Health check requested');
  res.json({ status: 'ok', message: 'Fuel EU Backend API is running' });
});

// API Routes
console.log('Registering route handlers...');
app.use('/routes', routeRoutes); // GET /routes, POST /routes/:id/baseline
app.use('/routes', comparisonRoutes); // GET /routes/comparison
app.use('/compliance', complianceRoutes); // GET /compliance/cb, GET /compliance/adjusted-cb
app.use('/banking', bankingRoutes); // GET /banking/records, POST /banking/bank, POST /banking/apply
app.use('/pools', poolRoutes); // POST /pools
app.use('/ships', shipRoutes); // GET /ships?year
console.log('Route handlers registered successfully');

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize database and start server
const startServer = async () => {
  try {
    console.log('Initializing database...');
    await initDatabase();
    console.log('Database initialized successfully');
    
    app.listen(PORT, () => {
      console.log('\n========================================');
      console.log('🚀 Server is running!');
      console.log(`📍 Port: ${PORT}`);
      console.log(`🌐 URL: http://localhost:${PORT}`);
      console.log(`\n📋 Available endpoints:`);
      console.log(`   GET  /health`);
      console.log(`   GET  /routes`);
      console.log(`   GET  /routes/comparison`);
      console.log(`   POST /routes/:id/baseline`);
      console.log(`   GET  /compliance/cb?shipId&year`);
      console.log(`   GET  /compliance/adjusted-cb?shipId&year`);
      console.log(`   GET  /banking/records?shipId&year`);
      console.log(`   POST /banking/bank`);
      console.log(`   POST /banking/apply`);
      console.log(`   POST /pools`);
      console.log(`   GET  /ships?year`);
      console.log('========================================\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

