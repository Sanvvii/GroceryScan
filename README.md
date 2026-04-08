# GroceryScan

GroceryScan is an advanced, full-stack ingredient analyzer and nutritional tracking application. It utilizes OCR (Optical Character Recognition) to extract text directly from ingredient lists on product packaging. The application processes the scanned items and classifies them based on their health impact (e.g., natural/healthy, mildly processed, highly processed) to assist users in making informed nutritional choices.

## Features

- **OCR Ingredient Scanning**: Employs Tesseract.js to read ingredient lists from photos of packaging.
- **Nutritional Classification Engine**: A backend service that processes extracted text to classify ingredients by health impact.
- **Premium Dashboard**: A sleek, dynamic UI leveraging detailed data visualization and metrics to track nutritional insights.
- **Multi-Platform Capability**: Supports barcode scanning, robust data processing APIs, and is extensible to mobile integration.

## Technology Stack

- **Frontend**: React 19, Vite, Framer Motion, Lucide React
- **Backend Architecture**: Node.js & Express (located in `/backend`)
- **Scanning Technology**: Tesseract.js (OCR), QuaggaJS, and ZXing (Barcode)

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)

### Installation

1. Install the main frontend dependencies:
   ```bash
   npm install
   ```

2. Navigate to the backend folder and install its dependencies:
   ```bash
   cd backend
   npm install
   ```

### Running the Application Locally

1. **Start the backend development server**:
   ```bash
   cd backend
   npm start
   ```

2. **Start the frontend application** (in a separate terminal):
   ```bash
   npm run dev
   ```

Your frontend should now be running on `http://localhost:5173` with the backend API serving requests to power the scanning mechanisms.
