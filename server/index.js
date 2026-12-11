import { initDatabase } from './db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 3001);
const db = initDatabase();
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Wedding Gift Registry server running on http://localhost:${PORT}`);
});
