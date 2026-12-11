import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { initDatabase } from './db.js';
import { createApp } from './app.js';

function startTestServer() {
  const db = initDatabase(':memory:');
  const app = createApp(db);
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        db,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });
}

test('registry lifecycle: Anubhav & Swati sample, guest invite code auth, claim, and release', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Seeded Anubhav & Swati registry exists and does NOT leak guest_code in list
    const listRes = await fetch(`${baseUrl}/api/registries`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.registries[0].slug, 'anubhav-and-swati');
    assert.equal(listData.registries[0].couple_names, 'Anubhav & Swati');
    assert.equal(listData.registries[0].wedding_date, '2027-02-25');
    assert.equal(listData.registries[0].guest_code, undefined);

    // 2. Unauthenticated GET to sample registry returns locked: true and empty gifts
    const lockedRes = await fetch(`${baseUrl}/api/registries/anubhav-and-swati`);
    assert.equal(lockedRes.status, 200);
    const lockedData = await lockedRes.json();
    assert.equal(lockedData.locked, true);
    assert.equal(lockedData.gifts.length, 0);

    // 3. Unlock sample registry with guest invite code ANUB26
    const unlockSampleRes = await fetch(`${baseUrl}/api/registries/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest_code: 'anub26' }),
    });
    assert.equal(unlockSampleRes.status, 200);
    const unlockedSample = await unlockSampleRes.json();
    assert.equal(unlockedSample.slug, 'anubhav-and-swati');

    // 4. Create a new couple registry with custom guest invite code
    const createRes = await fetch(`${baseUrl}/api/registries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        couple_names: 'Rohan & Diya',
        wedding_date: '2027-11-18',
        venue: 'Garden Courtyard',
        welcome_note: 'Come celebrate with us!',
        currency: '₹',
        guest_code: 'RODI18',
        passcode: 'love123',
      }),
    });
    assert.equal(createRes.status, 201);
    const { registry } = await createRes.json();
    assert.equal(registry.slug, 'rohan-and-diya');
    assert.equal(registry.guest_code, 'RODI18');

    // 5. Reject gift creation without couple passcode
    const unauthGiftRes = await fetch(`${baseUrl}/api/registries/${registry.slug}/gifts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Stand Mixer', quantity: 2 }),
    });
    assert.equal(unauthGiftRes.status, 401);

    // 6. Add a gift need with couple passcode
    const addGiftRes = await fetch(`${baseUrl}/api/registries/${registry.slug}/gifts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-registry-passcode': 'love123',
      },
      body: JSON.stringify({
        title: 'Ceramic Tea Set',
        description: 'For quiet morning chai together',
        category: 'Kitchen & Dining',
        price: 3500,
        quantity: 2,
        priority: 'must_have',
      }),
    });
    assert.equal(addGiftRes.status, 201);
    const { gift } = await addGiftRes.json();
    assert.equal(gift.remaining_quantity, 2);

    // 7. Reject claim without valid guest invite code
    const unauthClaimRes = await fetch(`${baseUrl}/api/registries/${registry.slug}/gifts/${gift.id}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest_name: 'Priya Sharma', quantity: 1 }),
    });
    assert.equal(unauthClaimRes.status, 401);

    // 8. Guest claims 1 of 2 with valid x-guest-code
    const claimRes = await fetch(`${baseUrl}/api/registries/${registry.slug}/gifts/${gift.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-guest-code': 'RODI18',
      },
      body: JSON.stringify({
        guest_name: 'Priya Sharma',
        guest_contact: 'priya@example.com',
        quantity: 1,
        wish_message: 'Wishing you both endless joy!',
        attending: true,
      }),
    });
    assert.equal(claimRes.status, 201);
    const claimData = await claimRes.json();
    assert.equal(claimData.gift.remaining_quantity, 1);
    assert.ok(claimData.claim.claim_code);

    // 9. Prevent over-claiming
    const overClaimRes = await fetch(`${baseUrl}/api/registries/${registry.slug}/gifts/${gift.id}/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-guest-code': 'RODI18',
      },
      body: JSON.stringify({
        guest_name: 'Vikram',
        quantity: 2,
      }),
    });
    assert.equal(overClaimRes.status, 409);

    // 10. Unlocked guest view hides guest_contact & claim_code
    const guestViewRes = await fetch(`${baseUrl}/api/registries/${registry.slug}`, {
      headers: { 'x-guest-code': 'RODI18' },
    });
    assert.equal(guestViewRes.status, 200);
    const guestView = await guestViewRes.json();
    assert.equal(guestView.locked, false);
    assert.equal(guestView.wishes.length, 1);
    assert.equal(guestView.gifts[0].claims[0].guest_contact, undefined);
    assert.equal(guestView.gifts[0].claims[0].claim_code, undefined);

    // 11. Guest releases claim using claim_code + x-guest-code
    const releaseRes = await fetch(
      `${baseUrl}/api/registries/${registry.slug}/claims/${claimData.claim.id}?claim_code=${claimData.claim.claim_code}`,
      {
        method: 'DELETE',
        headers: { 'x-guest-code': 'RODI18' },
      }
    );
    assert.equal(releaseRes.status, 200);

    const afterRelease = await (
      await fetch(`${baseUrl}/api/registries/${registry.slug}`, {
        headers: { 'x-guest-code': 'RODI18' },
      })
    ).json();
    assert.equal(afterRelease.gifts[0].remaining_quantity, 2);
  } finally {
    server.close();
  }
});
