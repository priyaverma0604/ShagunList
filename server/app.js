import express from 'express';
import cors from 'cors';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import {
  generateClaimCode,
  generateGuestCode,
  hashPasscode,
  slugify,
  verifyPasscode,
} from './db.js';

const VALID_PRIORITIES = new Set(['must_have', 'normal', 'dream']);

function createRateLimiter({ windowMs = 60_000, max = 40 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      if (hits.size > 2000) hits.clear();
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    return next();
  };
}

function sanitizeRegistry(row, includePrivate = false) {
  const data = {
    id: row.id,
    slug: row.slug,
    couple_names: row.couple_names,
    wedding_date: row.wedding_date || '',
    venue: row.venue || '',
    welcome_note: row.welcome_note || '',
    currency: row.currency || '₹',
    show_claimer_names: Boolean(row.show_claimer_names),
    created_at: row.created_at,
  };
  if (includePrivate) {
    data.guest_code = row.guest_code;
  }
  return data;
}

function normalizeGuestCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function buildGiftsWithAvailability(db, registryId, showClaimerNames, includePrivate = false) {
  const gifts = db
    .prepare(
      "SELECT * FROM gifts WHERE registry_id = ? ORDER BY CASE priority WHEN 'must_have' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, id DESC"
    )
    .all(registryId);

  const claims = db
    .prepare('SELECT * FROM claims WHERE registry_id = ? ORDER BY id DESC')
    .all(registryId);

  const claimsByGift = new Map();
  for (const c of claims) {
    if (!claimsByGift.has(c.gift_id)) {
      claimsByGift.set(c.gift_id, []);
    }
    claimsByGift.get(c.gift_id).push(c);
  }

  return gifts.map((g) => {
    const giftClaims = claimsByGift.get(g.id) || [];
    const claimedQty = giftClaims.reduce((sum, c) => sum + c.quantity, 0);
    const remainingQty = Math.max(0, g.quantity - claimedQty);

    const publicClaims = giftClaims.map((c) => {
      const base = {
        id: c.id,
        gift_id: c.gift_id,
        guest_name: includePrivate || showClaimerNames ? c.guest_name : 'A Wedding Guest',
        quantity: c.quantity,
        wish_message: c.wish_message || '',
        attending: Boolean(c.attending),
        created_at: c.created_at,
      };
      if (includePrivate) {
        base.guest_contact = c.guest_contact || '';
        base.claim_code = c.claim_code;
      }
      return base;
    });

    return {
      ...g,
      claimed_quantity: claimedQty,
      remaining_quantity: remainingQty,
      is_fully_claimed: remainingQty === 0,
      claims: publicClaims,
    };
  });
}

export function createApp(db, options = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(compression());
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  const writeLimiter = createRateLimiter({ windowMs: 60_000, max: 45 });
  app.use('/api/registries/unlock', writeLimiter);
  app.use('/api/registries/:slug/auth', writeLimiter);
  app.use('/api/registries/:slug/guest-auth', writeLimiter);
  app.use('/api/registries/:slug/gifts/:giftId/claim', writeLimiter);

  function getRegistryBySlug(slug) {
    return db.prepare('SELECT * FROM registries WHERE slug = ?').get(slug);
  }

  function isHostAuthorized(req, registry) {
    const passcode = req.header('x-registry-passcode') || '';
    return verifyPasscode(passcode, registry.passcode_hash);
  }

  function isGuestAuthorized(req, registry) {
    if (isHostAuthorized(req, registry)) return true;
    const supplied = normalizeGuestCode(req.header('x-guest-code') || req.query.code || '');
    return Boolean(supplied) && supplied === registry.guest_code;
  }

  function requirePasscode(req, res, registry) {
    if (!isHostAuthorized(req, registry)) {
      res.status(401).json({ error: 'Invalid couple passcode. Please unlock management mode first.' });
      return false;
    }
    return true;
  }

  function requireGuestAccess(req, res, registry) {
    if (!isGuestAuthorized(req, registry)) {
      res.status(401).json({ error: 'Valid wedding invite code is required to access this list.' });
      return false;
    }
    return true;
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Lookup a specific couple's registry using the invite code shared by the couple
  app.post('/api/registries/unlock', (req, res) => {
    const code = normalizeGuestCode(req.body?.guest_code);
    if (!code) {
      return res.status(400).json({ error: 'Please enter your wedding invite code.' });
    }
    const registry = db.prepare('SELECT * FROM registries WHERE UPPER(guest_code) = ?').get(code);
    if (!registry) {
      return res.status(404).json({
        error: 'No wedding registry matches that invite code. Please check the code shared by the couple.',
      });
    }
    res.json({
      slug: registry.slug,
      couple_names: registry.couple_names,
      guest_code: registry.guest_code,
    });
  });

  app.get('/api/registries', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const rows = db
      .prepare(`
        SELECT id, slug, couple_names, wedding_date, venue, created_at
        FROM registries
        ORDER BY id DESC
      `)
      .all();

    const filtered = q
      ? rows.filter(
          (r) =>
            r.couple_names.toLowerCase().includes(q) ||
            r.slug.toLowerCase().includes(q) ||
            (r.venue || '').toLowerCase().includes(q)
        )
      : rows;

    res.json({ registries: filtered });
  });

  app.post('/api/registries', (req, res) => {
    const {
      couple_names,
      wedding_date = '',
      venue = '',
      welcome_note = '',
      currency = '₹',
      passcode,
      guest_code,
      show_claimer_names = true,
    } = req.body || {};

    const cleanNames = String(couple_names || '').trim();
    const cleanPasscode = String(passcode || '').trim();

    if (cleanNames.length < 2) {
      return res.status(400).json({ error: 'Please enter the couple names (at least 2 characters).' });
    }
    if (cleanPasscode.length < 3) {
      return res.status(400).json({ error: 'Please set a couple passcode of at least 3 characters.' });
    }

    let finalGuestCode = normalizeGuestCode(guest_code);
    if (finalGuestCode) {
      if (finalGuestCode.length < 4 || finalGuestCode.length > 16) {
        return res.status(400).json({
          error: 'Guest invite code must be 4 to 16 letters/numbers.',
        });
      }
      if (db.prepare('SELECT 1 FROM registries WHERE UPPER(guest_code) = ?').get(finalGuestCode)) {
        return res.status(409).json({
          error: 'That guest invite code is already in use. Please pick another one.',
        });
      }
    } else {
      finalGuestCode = generateGuestCode(cleanNames);
      while (db.prepare('SELECT 1 FROM registries WHERE UPPER(guest_code) = ?').get(finalGuestCode)) {
        finalGuestCode = generateGuestCode('');
      }
    }

    const baseSlug = slugify(cleanNames);
    let slug = baseSlug;
    let suffix = 2;
    while (db.prepare('SELECT 1 FROM registries WHERE slug = ?').get(slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO registries (slug, couple_names, wedding_date, venue, welcome_note, currency, guest_code, passcode_hash, show_claimer_names, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        slug,
        cleanNames,
        String(wedding_date || '').trim(),
        String(venue || '').trim(),
        String(welcome_note || '').trim(),
        String(currency || '₹').trim().slice(0, 4) || '₹',
        finalGuestCode,
        hashPasscode(cleanPasscode),
        show_claimer_names ? 1 : 0,
        now
      );

    const created = db.prepare('SELECT * FROM registries WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json({ registry: sanitizeRegistry(created, true) });
  });

  app.post('/api/registries/:slug/guest-auth', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    const code = normalizeGuestCode(req.body?.guest_code);
    if (!code || code !== registry.guest_code) {
      return res.status(401).json({
        authenticated: false,
        error: 'Incorrect invite code. Please check the code shared by the couple.',
      });
    }
    res.json({ authenticated: true, guest_code: registry.guest_code });
  });

  app.get('/api/registries/:slug', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }

    if (!isGuestAuthorized(req, registry)) {
      return res.json({
        locked: true,
        registry: {
          slug: registry.slug,
          couple_names: registry.couple_names,
          wedding_date: registry.wedding_date || '',
          venue: registry.venue || '',
        },
        gifts: [],
        wishes: [],
      });
    }

    const showNames = Boolean(registry.show_claimer_names);
    const gifts = buildGiftsWithAvailability(db, registry.id, showNames, false);

    const wishes = [];
    for (const gift of gifts) {
      for (const claim of gift.claims) {
        if (claim.wish_message && claim.wish_message.trim()) {
          wishes.push({
            id: claim.id,
            guest_name: claim.guest_name,
            gift_title: gift.title,
            wish_message: claim.wish_message,
            attending: claim.attending,
            created_at: claim.created_at,
          });
        }
      }
    }
    wishes.sort((a, b) => b.id - a.id);

    res.json({
      locked: false,
      registry: sanitizeRegistry(registry, false),
      gifts,
      wishes,
    });
  });

  app.post('/api/registries/:slug/auth', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    const passcode = String(req.body?.passcode || '');
    if (!verifyPasscode(passcode, registry.passcode_hash)) {
      return res.status(401).json({ authenticated: false, error: 'Incorrect couple passcode.' });
    }
    res.json({ authenticated: true, registry: sanitizeRegistry(registry, true) });
  });

  app.get('/api/registries/:slug/manage', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requirePasscode(req, res, registry)) return;

    const gifts = buildGiftsWithAvailability(db, registry.id, true, true);
    const giftTitleById = new Map(gifts.map((g) => [g.id, g.title]));

    const claims = db
      .prepare('SELECT * FROM claims WHERE registry_id = ? ORDER BY id DESC')
      .all(registry.id)
      .map((c) => ({
        ...c,
        attending: Boolean(c.attending),
        gift_title: giftTitleById.get(c.gift_id) || 'Gift Item',
      }));

    res.json({
      registry: sanitizeRegistry(registry, true),
      gifts,
      claims,
    });
  });

  app.patch('/api/registries/:slug', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requirePasscode(req, res, registry)) return;

    const {
      couple_names,
      wedding_date,
      venue,
      welcome_note,
      currency,
      show_claimer_names,
      guest_code,
      new_passcode,
    } = req.body || {};

    const nextNames = couple_names !== undefined ? String(couple_names).trim() : registry.couple_names;
    if (nextNames.length < 2) {
      return res.status(400).json({ error: 'Couple names must be at least 2 characters.' });
    }

    let nextGuestCode = registry.guest_code;
    if (guest_code !== undefined) {
      const normalized = normalizeGuestCode(guest_code);
      if (normalized.length < 4 || normalized.length > 16) {
        return res.status(400).json({ error: 'Guest invite code must be 4 to 16 letters/numbers.' });
      }
      const conflict = db
        .prepare('SELECT id FROM registries WHERE UPPER(guest_code) = ? AND id != ?')
        .get(normalized, registry.id);
      if (conflict) {
        return res.status(409).json({ error: 'That guest invite code is already taken.' });
      }
      nextGuestCode = normalized;
    }

    let nextPassHash = registry.passcode_hash;
    if (new_passcode !== undefined && String(new_passcode).trim().length > 0) {
      if (String(new_passcode).trim().length < 3) {
        return res.status(400).json({ error: 'New passcode must be at least 3 characters.' });
      }
      nextPassHash = hashPasscode(String(new_passcode).trim());
    }

    db.prepare(`
      UPDATE registries
      SET couple_names = ?, wedding_date = ?, venue = ?, welcome_note = ?, currency = ?, guest_code = ?, show_claimer_names = ?, passcode_hash = ?
      WHERE id = ?
    `).run(
      nextNames,
      wedding_date !== undefined ? String(wedding_date).trim() : registry.wedding_date,
      venue !== undefined ? String(venue).trim() : registry.venue,
      welcome_note !== undefined ? String(welcome_note).trim() : registry.welcome_note,
      currency !== undefined ? (String(currency).trim().slice(0, 4) || '₹') : registry.currency,
      nextGuestCode,
      show_claimer_names !== undefined ? (show_claimer_names ? 1 : 0) : registry.show_claimer_names,
      nextPassHash,
      registry.id
    );

    const updated = getRegistryBySlug(req.params.slug);
    res.json({ registry: sanitizeRegistry(updated, true) });
  });

  app.post('/api/registries/:slug/gifts', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requirePasscode(req, res, registry)) return;

    const {
      title,
      description = '',
      category = 'Home & Living',
      price = null,
      quantity = 1,
      priority = 'normal',
      product_url = '',
      image_url = '',
    } = req.body || {};

    const cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Gift title is required.' });
    }

    const parsedQty = Number.parseInt(quantity, 10);
    if (!Number.isFinite(parsedQty) || parsedQty < 1 || parsedQty > 500) {
      return res.status(400).json({ error: 'Quantity must be between 1 and 500.' });
    }

    let parsedPrice = null;
    if (price !== null && price !== '' && price !== undefined) {
      const p = Number(price);
      if (!Number.isFinite(p) || p < 0) {
        return res.status(400).json({ error: 'Price must be a positive number.' });
      }
      parsedPrice = p;
    }

    const cleanPriority = VALID_PRIORITIES.has(priority) ? priority : 'normal';
    const now = new Date().toISOString();

    const info = db
      .prepare(`
        INSERT INTO gifts (registry_id, title, description, category, price, quantity, priority, product_url, image_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        registry.id,
        cleanTitle,
        String(description || '').trim(),
        String(category || 'Home & Living').trim() || 'Home & Living',
        parsedPrice,
        parsedQty,
        cleanPriority,
        String(product_url || '').trim(),
        String(image_url || '').trim(),
        now
      );

    const gifts = buildGiftsWithAvailability(db, registry.id, true, true);
    const created = gifts.find((g) => g.id === Number(info.lastInsertRowid));
    res.status(201).json({ gift: created });
  });

  app.patch('/api/registries/:slug/gifts/:giftId', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requirePasscode(req, res, registry)) return;

    const giftId = Number.parseInt(req.params.giftId, 10);
    const existing = db.prepare('SELECT * FROM gifts WHERE id = ? AND registry_id = ?').get(giftId, registry.id);
    if (!existing) {
      return res.status(404).json({ error: 'Gift item not found.' });
    }

    const body = req.body || {};
    const title = body.title !== undefined ? String(body.title).trim() : existing.title;
    if (!title) {
      return res.status(400).json({ error: 'Gift title cannot be empty.' });
    }

    const claimedRow = db
      .prepare('SELECT COALESCE(SUM(quantity), 0) AS claimed FROM claims WHERE gift_id = ?')
      .get(giftId);

    const quantity = body.quantity !== undefined ? Number.parseInt(body.quantity, 10) : existing.quantity;
    if (!Number.isFinite(quantity) || quantity < Math.max(1, claimedRow.claimed)) {
      return res.status(400).json({
        error: `Quantity must be at least ${Math.max(1, claimedRow.claimed)} (already claimed by guests).`,
      });
    }

    let price = existing.price;
    if (body.price !== undefined) {
      if (body.price === null || body.price === '') {
        price = null;
      } else {
        const p = Number(body.price);
        if (!Number.isFinite(p) || p < 0) {
          return res.status(400).json({ error: 'Price must be a positive number.' });
        }
        price = p;
      }
    }

    const priority =
      body.priority !== undefined && VALID_PRIORITIES.has(body.priority) ? body.priority : existing.priority;

    db.prepare(`
      UPDATE gifts
      SET title = ?, description = ?, category = ?, price = ?, quantity = ?, priority = ?, product_url = ?, image_url = ?
      WHERE id = ? AND registry_id = ?
    `).run(
      title,
      body.description !== undefined ? String(body.description).trim() : existing.description,
      body.category !== undefined ? (String(body.category).trim() || 'Home & Living') : existing.category,
      price,
      quantity,
      priority,
      body.product_url !== undefined ? String(body.product_url).trim() : existing.product_url,
      body.image_url !== undefined ? String(body.image_url).trim() : existing.image_url,
      giftId,
      registry.id
    );

    const gifts = buildGiftsWithAvailability(db, registry.id, true, true);
    const updated = gifts.find((g) => g.id === giftId);
    res.json({ gift: updated });
  });

  app.delete('/api/registries/:slug/gifts/:giftId', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requirePasscode(req, res, registry)) return;

    const giftId = Number.parseInt(req.params.giftId, 10);
    const info = db.prepare('DELETE FROM gifts WHERE id = ? AND registry_id = ?').run(giftId, registry.id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Gift item not found.' });
    }
    res.json({ ok: true });
  });

  app.post('/api/registries/:slug/gifts/:giftId/claim', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requireGuestAccess(req, res, registry)) return;

    const giftId = Number.parseInt(req.params.giftId, 10);
    const {
      guest_name,
      guest_contact = '',
      quantity = 1,
      wish_message = '',
      attending = true,
    } = req.body || {};

    const cleanGuest = String(guest_name || '').trim();
    if (cleanGuest.length < 2) {
      return res.status(400).json({ error: 'Please enter your name so the couple knows who to thank.' });
    }

    const requestedQty = Number.parseInt(quantity, 10);
    if (!Number.isFinite(requestedQty) || requestedQty < 1) {
      return res.status(400).json({ error: 'Claim quantity must be at least 1.' });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const gift = db.prepare('SELECT * FROM gifts WHERE id = ? AND registry_id = ?').get(giftId, registry.id);
      if (!gift) {
        db.exec('ROLLBACK');
        return res.status(404).json({ error: 'Gift item not found.' });
      }

      const claimedRow = db
        .prepare('SELECT COALESCE(SUM(quantity), 0) AS claimed FROM claims WHERE gift_id = ?')
        .get(giftId);

      const remaining = gift.quantity - claimedRow.claimed;
      if (remaining <= 0) {
        db.exec('ROLLBACK');
        return res.status(409).json({ error: 'This gift has already been claimed by another guest.' });
      }
      if (requestedQty > remaining) {
        db.exec('ROLLBACK');
        return res.status(409).json({ error: `Only ${remaining} remaining to claim for this gift.` });
      }

      const claimCode = generateClaimCode();
      const now = new Date().toISOString();
      const info = db
        .prepare(`
          INSERT INTO claims (gift_id, registry_id, guest_name, guest_contact, quantity, wish_message, attending, claim_code, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(
          giftId,
          registry.id,
          cleanGuest,
          String(guest_contact || '').trim(),
          requestedQty,
          String(wish_message || '').trim(),
          attending ? 1 : 0,
          claimCode,
          now
        );

      db.exec('COMMIT');

      const createdClaim = db.prepare('SELECT * FROM claims WHERE id = ?').get(Number(info.lastInsertRowid));
      const gifts = buildGiftsWithAvailability(db, registry.id, Boolean(registry.show_claimer_names), false);
      const updatedGift = gifts.find((g) => g.id === giftId);

      res.status(201).json({
        claim: {
          ...createdClaim,
          attending: Boolean(createdClaim.attending),
        },
        gift: updatedGift,
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      console.error('Claim failed:', err);
      res.status(500).json({ error: 'Could not claim this gift. Please try again.' });
    }
  });

  app.delete('/api/registries/:slug/claims/:claimId', (req, res) => {
    const registry = getRegistryBySlug(req.params.slug);
    if (!registry) {
      return res.status(404).json({ error: 'Wedding registry not found.' });
    }
    if (!requireGuestAccess(req, res, registry)) return;

    const claimId = Number.parseInt(req.params.claimId, 10);
    const claim = db.prepare('SELECT * FROM claims WHERE id = ? AND registry_id = ?').get(claimId, registry.id);
    if (!claim) {
      return res.status(404).json({ error: 'Claim record not found.' });
    }

    const isHost = isHostAuthorized(req, registry);
    const suppliedCode = String(req.query.claim_code || req.body?.claim_code || '').trim().toUpperCase();

    if (!isHost && suppliedCode !== claim.claim_code) {
      return res.status(401).json({ error: 'Valid claim code or couple passcode required to release this gift.' });
    }

    db.prepare('DELETE FROM claims WHERE id = ?').run(claimId);
    res.json({ ok: true });
  });

  // Serve built frontend in production / standalone mode with cache headers
  const distDir = options.distDir || path.join(process.cwd(), 'dist');
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    app.use(
      express.static(distDir, {
        maxAge: '1y',
        immutable: true,
        setHeaders(res, filePath) {
          if (
            filePath.endsWith('index.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.setHeader('Cache-Control', 'no-cache');
        return res.sendFile(indexFile);
      }
      return next();
    });
  }

  return app;
}
