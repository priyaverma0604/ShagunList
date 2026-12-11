import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Hash a passcode with a random salt using SHA-256.
 * @param {string} passcode
 * @returns {string}
 */
export function hashPasscode(passcode) {
  const salt = crypto.randomBytes(8).toString('hex');
  const hash = crypto.createHash('sha256').update(`${salt}:${passcode}`).digest('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify a passcode against a stored salt:hash string.
 * @param {string} passcode
 * @param {string} stored
 * @returns {boolean}
 */
export function verifyPasscode(passcode, stored) {
  if (!passcode || !stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  const actual = crypto.createHash('sha256').update(`${salt}:${passcode}`).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}

/**
 * Create a clean URL slug from couple names.
 * @param {string} text
 * @returns {string}
 */
export function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'our-wedding';
}

/**
 * Generate a short uppercase alphanumeric claim reference code.
 * @returns {string}
 */
export function generateClaimCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

/**
 * Generate a clean, memorable guest invite code (e.g. ANUB42).
 * @param {string} [coupleNames]
 * @returns {string}
 */
export function generateGuestCode(coupleNames = '') {
  const prefix = String(coupleNames)
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const needed = Math.max(2, 6 - prefix.length);
  for (let i = 0; i < needed; i++) {
    suffix += chars[crypto.randomInt(0, chars.length)];
  }
  return `${prefix}${suffix}`;
}

/**
 * Initialize SQLite database, tables, and seed sample registry if empty.
 * @param {string} [dbPath]
 * @returns {DatabaseSync}
 */
export function initDatabase(dbPath) {
  const targetPath = dbPath || process.env.DB_PATH || path.join(process.cwd(), 'data', 'registry.db');
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA temp_store = MEMORY;
      PRAGMA cache_size = -2000;
    `);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS registries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      couple_names TEXT NOT NULL,
      wedding_date TEXT DEFAULT '',
      venue TEXT DEFAULT '',
      welcome_note TEXT DEFAULT '',
      currency TEXT NOT NULL DEFAULT '₹',
      guest_code TEXT UNIQUE NOT NULL,
      passcode_hash TEXT NOT NULL,
      show_claimer_names INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registry_id INTEGER NOT NULL REFERENCES registries(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Home & Living',
      price REAL,
      quantity INTEGER NOT NULL DEFAULT 1,
      priority TEXT NOT NULL DEFAULT 'normal',
      product_url TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gift_id INTEGER NOT NULL REFERENCES gifts(id) ON DELETE CASCADE,
      registry_id INTEGER NOT NULL REFERENCES registries(id) ON DELETE CASCADE,
      guest_name TEXT NOT NULL,
      guest_contact TEXT DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 1,
      wish_message TEXT DEFAULT '',
      attending INTEGER NOT NULL DEFAULT 1,
      claim_code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_gifts_registry_id ON gifts(registry_id);
    CREATE INDEX IF NOT EXISTS idx_claims_registry_id ON claims(registry_id);
    CREATE INDEX IF NOT EXISTS idx_claims_gift_id ON claims(gift_id);
  `);

  // Safe migration for any existing DB created before guest_code existed
  const cols = db.prepare('PRAGMA table_info(registries)').all();
  const hasGuestCode = cols.some((c) => c.name === 'guest_code');
  if (!hasGuestCode) {
    db.exec('ALTER TABLE registries ADD COLUMN guest_code TEXT;');
    const existingRows = db.prepare('SELECT id, couple_names FROM registries').all();
    for (const row of existingRows) {
      let code = generateGuestCode(row.couple_names);
      while (db.prepare('SELECT 1 FROM registries WHERE guest_code = ?').get(code)) {
        code = generateGuestCode('');
      }
      db.prepare('UPDATE registries SET guest_code = ? WHERE id = ?').run(code, row.id);
    }
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_registries_guest_code ON registries(guest_code);');
  }

  const countRow = db.prepare('SELECT COUNT(*) AS count FROM registries').get();
  if (countRow.count === 0) {
    seedSampleRegistry(db);
  }

  return db;
}

function seedSampleRegistry(db) {
  const now = new Date().toISOString();
  const insertRegistry = db.prepare(`
    INSERT INTO registries (slug, couple_names, wedding_date, venue, welcome_note, currency, guest_code, passcode_hash, show_claimer_names, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const res = insertRegistry.run(
    'anubhav-and-swati',
    'Anubhav & Swati',
    '2027-02-25',
    'The Courtyard Pavilion, Jaipur',
    'Celebrating our wedding on 25th February 2027! Having you with us is the biggest blessing. As we set up our new home together, here is a list of things we truly need and will cherish every day.',
    '₹',
    'ANUB26',
    hashPasscode('2027'),
    1,
    now
  );

  const registryId = Number(res.lastInsertRowid);

  const insertGift = db.prepare(`
    INSERT INTO gifts (registry_id, title, description, category, price, quantity, priority, product_url, image_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleGifts = [
    [
      'Cast Iron Dutch Oven (5.5 Qt)',
      'For Sunday curries, slow-cooked dals, and cozy dinners when family visits. Warm cream or sage finish!',
      'Kitchen & Dining',
      8500,
      1,
      'must_have',
      'https://www.lecreuset.com',
      'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Handcrafted Ceramic Dinner Set',
      'Matte speckled stoneware plates and serving bowls for hosting friends. We need 4 place settings in total.',
      'Kitchen & Dining',
      2400,
      4,
      'must_have',
      '',
      'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Espresso & Filter Coffee Maker',
      'Our mornings start with coffee together—a compact home espresso station so we can skip cafe lines.',
      'Kitchen & Dining',
      18500,
      1,
      'dream',
      '',
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Organic Cotton Linen Bedding Set',
      'King size in oat or warm sage for our master bedroom.',
      'Bedroom & Bath',
      7200,
      1,
      'must_have',
      '',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Plush Bath Towel Bundle',
      'Soft bath sheets and hand towels—2 sets so guests always have fresh linens.',
      'Bedroom & Bath',
      2800,
      2,
      'normal',
      '',
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Warm Brass Table Lamp',
      'Soft ambient lighting for our living room reading corner.',
      'Home & Living',
      4500,
      1,
      'normal',
      '',
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Honeymoon Sunset Dinner Experience',
      'Contribute to a memorable candlelit dinner on our honeymoon trip!',
      'Experiences',
      6000,
      2,
      'dream',
      '',
      'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80',
    ],
    [
      'Smart Robot Vacuum & Mop',
      'Makes daily home upkeep effortless for both of us after busy workdays!',
      'Essentials',
      21000,
      1,
      'must_have',
      '',
      'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=900&q=80',
    ],
  ];

  const giftIds = [];
  for (const g of sampleGifts) {
    const info = insertGift.run(registryId, g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7], now);
    giftIds.push(Number(info.lastInsertRowid));
  }

  const insertClaim = db.prepare(`
    INSERT INTO claims (gift_id, registry_id, guest_name, guest_contact, quantity, wish_message, attending, claim_code, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertClaim.run(
    giftIds[1],
    registryId,
    'Ritu Mausi & Rajesh Uncle',
    'ritu@example.com',
    2,
    'Wishing Anubhav & Swati a lifetime of warm meals, laughter, and togetherness! Excited for 25th Feb.',
    1,
    'RITU26',
    now
  );

  insertClaim.run(
    giftIds[5],
    registryId,
    'Karan & Neha',
    'karan@example.com',
    1,
    'May your new home always glow with love and happiness. See you at the wedding!',
    1,
    'KRN882',
    now
  );
}
