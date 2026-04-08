import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Basic Route for testing
app.get('/', (req, res) => {
  res.json({ message: 'GroceryScan API is running!' });
});

// Ingredient OCR Text Classification endpoint
app.post('/api/analyze-text', (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Text is required' });
  }

  // Clean the text from the OCR (remove newlines, extra spaces)
  const cleanedText = text.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  
  // A naive split to get ingredients. Usually separated by commas or dots.
  // Real world apps might use an NLP model, but this works well for our demo.
  let rawIngredients = cleanedText
    .split(/[,.]/)
    .map(s => s.trim().toLowerCase())
    .filter(s => s.length > 2 && s.length < 50); // Filter out tiny fragments or massive un-split sentences
  
  // If OCR failed to find commas and gave us a big block, just chunk it.
  if (rawIngredients.length <= 1) {
    rawIngredients = cleanedText.split(' ').map(s => s.trim().toLowerCase()).filter(s => s.length > 3);
  }

  if (rawIngredients.length === 0) {
     return res.status(400).json({ error: 'Could not detect any valid ingredients' });
  }

  // Danger dictionaries
  const badKeywords = ['sugar', 'syrup', 'artificial', 'color', 'sweetener', 'preservative', 'nitrate', 'red', 'blue', 'yellow', 'fructose', 'hydrogenated', 'msg', 'monosodium', 'bht', 'bha'];
  const warnKeywords = ['gum', 'flavor', 'flavour', 'acid', 'extract', 'sodium', 'maltodextrin', 'dextrose', 'soy', 'modified'];

  let badCount = 0;
  let warnCount = 0;

  const ingredients = rawIngredients.map(ing => {
    let status = 'good';
    let desc = 'Natural or whole ingredient';

    if (badKeywords.some(k => ing.includes(k))) {
      status = 'bad';
      desc = 'Highly processed, synthetic, or unhealthy additive';
      badCount++;
    } else if (warnKeywords.some(k => ing.includes(k))) {
      status = 'warn';
      desc = 'Mildly processed additive - watch intake';
      warnCount++;
    }

    return {
      name: ing,
      status,
      desc
    };
  });

  // Calculate Health Score logic
  let healthCategory = 'Healthy';
  let healthScore = 100 - (badCount * 18) - (warnCount * 6);
  if (healthScore < 0) healthScore = 0;

  if (badCount > 1 || healthScore < 50) {
    healthCategory = 'Too Processed';
  } else if (warnCount > 2 || badCount === 1 || healthScore <= 80) {
    healthCategory = 'Mildly Processed';
  }

  const productData = {
    name: "Scanned Ingredients",
    brand: "Unknown Product",
    category: healthCategory,
    healthScore,
    ingredients
  };

  res.json({ product: productData });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
