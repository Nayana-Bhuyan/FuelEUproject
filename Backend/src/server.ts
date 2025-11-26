import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import complianceRoutes from './routes/compliance.routes';
import bankingRoutes from './routes/banking.routes';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';
import { initDatabase } from './config/database';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
initDatabase();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/compliance', complianceRoutes);
app.use('/banking', bankingRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Fuel EU Compliance API is running' });
});

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📊 Compliance endpoint: GET /compliance/cb?year=YYYY`);
  console.log(`🏦 Banking endpoints: POST /banking/bank, POST /banking/apply`);
});
