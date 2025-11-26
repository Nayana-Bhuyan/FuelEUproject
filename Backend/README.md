# Fuel EU Compliance Backend - Banking Module

Backend API for the Fuel EU Compliance Dashboard implementing Article 20 (Banking).

## Features

- **Compliance Data Management**: Track compliance balances by year
- **Banking Operations**: Bank surplus compliance and apply banked credits to deficits
- **RESTful API**: Clean, well-structured endpoints

## Setup

1. Install dependencies:
```bash
npm install
```

2. Initialize the database (optional - creates sample data):
```bash
npm run init-db
```

3. Start the development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
npm start
```

## API Endpoints

### GET /compliance/cb?year=YYYY
Get compliance data for a specific year.

**Query Parameters:**
- `year` (required): The year to query (e.g., 2024)

**Response:**
```json
{
  "success": true,
  "data": {
    "year": 2024,
    "cb_before": 100,
    "cb_after": 100,
    "banked": 0,
    "applied": 0
  },
  "error": null
}
```

### POST /banking/bank
Bank surplus compliance balance.

**Request Body:**
```json
{
  "year": 2024
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "year": 2024,
    "cb_before": 100,
    "cb_after": 0,
    "banked": 100,
    "applied": 0
  },
  "error": null
}
```

**Validation:**
- Returns 400 if `cb_before <= 0`

### POST /banking/apply
Apply banked credits to offset deficit.

**Request Body:**
```json
{
  "year": 2025
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "year": 2025,
    "cb_before": -50,
    "cb_after": 0,
    "banked": 50,
    "applied": 50
  },
  "error": null
}
```

**Validation:**
- Returns 400 if `banked <= 0`
- Returns 400 if `cb_before >= 0` (no deficit)

## Data Model

The `compliance` table stores:
- `year`: Primary key (INTEGER)
- `cb_before`: Compliance balance before banking operations (REAL)
- `cb_after`: Compliance balance after banking operations (REAL)
- `banked`: Total stored surplus (REAL)
- `applied`: Amount applied from banked to deficit (REAL)
- `created_at`: Timestamp (DATETIME)
- `updated_at`: Timestamp (DATETIME)

## Project Structure

```
Backend/
├── src/
│   ├── database/
│   │   ├── db.ts          # Database connection and schema
│   │   └── init.ts        # Database initialization
│   ├── models/
│   │   └── ComplianceModel.ts
│   ├── services/
│   │   ├── ComplianceService.ts
│   │   └── BankingService.ts
│   ├── controllers/
│   │   ├── ComplianceController.ts
│   │   └── BankingController.ts
│   ├── routes/
│   │   ├── compliance.routes.ts
│   │   └── banking.routes.ts
│   ├── middleware/
│   │   ├── errorHandler.ts
│   │   └── notFound.ts
│   ├── types/
│   │   └── compliance.ts
│   └── server.ts          # Main server file
├── package.json
├── tsconfig.json
└── README.md
```

## Environment Variables

Create a `.env` file (see `.env.example`):
- `PORT`: Server port (default: 3000)
- `DB_PATH`: Path to SQLite database file (default: ./database/fuel_eu.db)
- `NODE_ENV`: Environment (development/production)

## Error Handling

All endpoints return a consistent response format:
```json
{
  "success": boolean,
  "data": ComplianceData | null,
  "error": string | null
}
```

Error status codes:
- `400`: Bad Request (validation errors)
- `404`: Not Found (route not found)
- `500`: Internal Server Error
