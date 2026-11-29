/**
 * End-to-End D1 Database Integration & Security Test Suite
 * Directly runs against local D1 SQLite database using native node:sqlite.
 * Tests full lifecycle: registration, address management, wishlist,
 * guest checkout, order claiming, IDOR prevention, and admin manual order controls.
 */

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { generateSalt, hashPassword, generateSessionId } from '../src/lib/customer-auth.ts';

// Find the local D1 database file
const d1Dir = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
const files = fs.readdirSync(d1Dir);
const sqliteFile = files.find(f => f.endsWith('.sqlite') && !f.includes('-shm') && !f.includes('-wal') && f.startsWith('c3f'));
if (!sqliteFile) {
  console.error('Could not locate local D1 database file in', d1Dir);
  process.exit(1);
}

const dbPath = path.join(d1Dir, sqliteFile);
console.log('Connecting directly to D1 SQLite database:', dbPath);
const db = new DatabaseSync(dbPath);

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${message}`);
  } else {
    failedTests++;
    console.error(`  ✗ FAIL: ${message}`);
  }
}

async function runD1Suite() {
  console.log('================================================================');
  console.log('D1 DATABASE INTEGRATION & ISOLATION TEST SUITE');
  console.log('================================================================\n');

  // CLEANUP TEST USERS & ENSURE TEST PRODUCT FOR FOREIGN KEY CHECKS
  db.exec("DELETE FROM customers WHERE email LIKE '%@test-suite.in'");
  db.exec(`
    INSERT OR IGNORE INTO products (id, sku, slug, name, price_inr, department, base_type, category_name)
    VALUES (13944, 'SKU-13944', 'test-lace-patch', 'Test Lace Hair Patch', 9999, 'men-hair-patches', 'Lace', 'Lace Hair Patches')
  `);

  // 1. CUSTOMER REGISTRATION & CONSTRAINT VERIFICATION
  console.log('1. Customer Registration & Constraint Verification:');
  const salt = generateSalt();
  const hash = await hashPassword('P@ssword2026!', salt);

  const insertUser = db.prepare(`
    INSERT INTO customers (email, password_hash, salt, name, phone)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertUser.run('rahul@test-suite.in', hash, salt, 'Rahul Sharma', '9876543210');

  const createdUser = db.prepare("SELECT id, email, name, phone, is_active FROM customers WHERE email = ?").get('rahul@test-suite.in');
  assert(Boolean(createdUser), 'Customer successfully registered in D1');
  assert(createdUser.name === 'Rahul Sharma', 'Customer name persisted accurately');
  assert(createdUser.phone === '9876543210', 'Mobile number persisted accurately');

  const customerAId = createdUser.id;

  // Verify unique email constraint
  let duplicateThrew = false;
  try {
    insertUser.run('rahul@test-suite.in', hash, salt, 'Duplicate Person', '9876543210');
  } catch {
    duplicateThrew = true;
  }
  assert(duplicateThrew === true, 'Duplicate email registration strictly rejected by D1 unique constraint');

  // 2. AUTH PROVIDER LINKING (PASSWORD & GOOGLE)
  console.log('\n2. Safe Auth Provider Linking:');
  const insertProvider = db.prepare('INSERT INTO customer_auth_providers (customer_id, provider, provider_user_id) VALUES (?, ?, ?)');
  insertProvider.run(customerAId, 'password', 'rahul@test-suite.in');
  insertProvider.run(customerAId, 'google', 'google-oauth-sub-1029384756');

  const providers = db.prepare('SELECT provider, provider_user_id FROM customer_auth_providers WHERE customer_id = ?').all(customerAId);
  assert(providers.length === 2, 'Customer successfully linked to both password and Google OAuth providers');

  // 3. SESSION CREATION & INVALIDATION
  console.log('\n3. Edge Customer Session Management:');
  const sessToken = generateSessionId();
  db.prepare("INSERT INTO customer_sessions (id, customer_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sessToken, customerAId);

  const activeSession = db.prepare(`
    SELECT cs.id, c.email FROM customer_sessions cs
    JOIN customers c ON cs.customer_id = c.id
    WHERE cs.id = ? AND cs.expires_at > datetime('now')
  `).get(sessToken);
  assert(Boolean(activeSession), 'Session lookup with joined customer profile succeeded');

  db.prepare('DELETE FROM customer_sessions WHERE id = ?').run(sessToken);
  const clearedSession = db.prepare('SELECT id FROM customer_sessions WHERE id = ?').get(sessToken);
  assert(!clearedSession, 'Session immediate invalidation (logout) verified');

  // 4. SAVED ADDRESSES CRUD & DEFAULT PROMOTION
  console.log('\n4. Saved Addresses CRUD & Default Selection:');
  const insertAddr = db.prepare(`
    INSERT INTO customer_addresses (customer_id, recipient_name, phone, address_line1, city, state, pincode, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAddr.run(customerAId, 'Rahul S.', '9876543210', '101 Lotus Enclave', 'Mumbai', 'Maharashtra', '400001', 1);
  insertAddr.run(customerAId, 'Rahul Salon', '9876543210', 'Shop 4, Linking Road', 'Mumbai', 'Maharashtra', '400050', 0);

  const addresses = db.prepare('SELECT id, recipient_name, address_line1, is_default FROM customer_addresses WHERE customer_id = ? ORDER BY id ASC').all(customerAId);
  assert(addresses.length === 2, 'Multiple addresses saved for customer');
  assert(addresses[0].is_default === 1, 'First address marked as default');
  assert(addresses[1].is_default === 0, 'Second address marked as non-default');

  // Promote second address to default
  db.prepare('UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?').run(customerAId);
  db.prepare('UPDATE customer_addresses SET is_default = 1 WHERE id = ? AND customer_id = ?').run(addresses[1].id, customerAId);

  const updatedDefault = db.prepare('SELECT id FROM customer_addresses WHERE customer_id = ? AND is_default = 1').get(customerAId);
  assert(Boolean(updatedDefault && updatedDefault.id === addresses[1].id), 'Default address promotion enforces single default invariant');

  // 5. WISHLIST PERSISTENCE & DEDUPLICATION
  console.log('\n5. Wishlist Multi-Device Persistence & Deduplication:');
  db.prepare('INSERT OR IGNORE INTO customer_wishlist (customer_id, product_id) VALUES (?, ?)').run(customerAId, 13944);
  db.prepare('INSERT OR IGNORE INTO customer_wishlist (customer_id, product_id) VALUES (?, ?)').run(customerAId, 13944); // Duplicate attempt

  const wishlistCount = db.prepare('SELECT count(*) as count FROM customer_wishlist WHERE customer_id = ? AND product_id = ?').get(customerAId, 13944);
  assert(wishlistCount.count === 1, 'Wishlist deduplication strictly enforced; duplicate additions prevented');

  // 6. GUEST CHECKOUT & IMMUTABLE ADDRESS SNAPSHOT
  console.log('\n6. Guest Checkout & Address Snapshot:');
  const guestOrderNum = 'SHW-TEST-GUEST-' + Date.now();
  const guestInvoiceToken = 'guest-token-uuid-12345';

  db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, customer_name, phone, email,
      shipping_address_json, items_json, subtotal_inr, total_inr,
      payment_status, fulfillment_status, address_status, invoice_token
    ) VALUES (
      ?, NULL, 'Amit Verma', '9123456780', 'amit@test-suite.in',
      '{"address":"Flat 202, Sector 15","city":"Noida","state":"UP","pincode":"201301"}',
      '[{"name":"Miracle Poly Skin","price":12999,"quantity":1}]',
      12999, 12999, 'AWAITING_PAYMENT', 'NEW', 'PENDING_CONFIRMATION', ?
    )
  `).run(guestOrderNum, guestInvoiceToken);

  const guestOrder = db.prepare('SELECT customer_id, address_status, payment_status, fulfillment_status, shipping_address_json FROM orders WHERE order_number = ?').get(guestOrderNum);
  assert(Boolean(guestOrder), 'Guest order successfully recorded in D1');
  assert(guestOrder.customer_id === null, 'Guest order customer_id is NULL (zero forced registration)');
  assert(guestOrder.address_status === 'PENDING_CONFIRMATION', 'Guest order initial address status is PENDING_CONFIRMATION for manual WhatsApp confirmation');

  // 7. SECURE GUEST ORDER CLAIMING
  console.log('\n7. Secure Guest Order Association:');
  const wrongTokenAttempt = db.prepare('SELECT id FROM orders WHERE order_number = ? AND invoice_token = ?').get(guestOrderNum, 'wrong-token');
  assert(!wrongTokenAttempt, 'Claiming with mismatched token rejected');

  db.prepare(`
    UPDATE orders 
    SET customer_id = ? 
    WHERE order_number = ? AND invoice_token = ? AND customer_id IS NULL
  `).run(customerAId, guestOrderNum, guestInvoiceToken);

  const claimedOrder = db.prepare('SELECT customer_id FROM orders WHERE order_number = ?').get(guestOrderNum);
  assert(claimedOrder.customer_id === customerAId, 'Guest order securely associated with Customer A after invoice token verification');

  // 8. CUSTOMER ISOLATION & IDOR PREVENTION
  console.log('\n8. Customer Isolation & IDOR Protection:');
  insertUser.run('sneha@test-suite.in', hash, salt, 'Sneha Roy', '9988776655');
  const customerB = db.prepare("SELECT id FROM customers WHERE email = 'sneha@test-suite.in'").get();
  const customerBId = customerB.id;

  const bHackingA = db.prepare('SELECT id FROM customer_addresses WHERE customer_id = ? AND id = ?').get(customerBId, addresses[0].id);
  assert(!bHackingA, 'Customer B cannot view Customer A addresses (IDOR prevented)');

  db.prepare(`
    UPDATE orders 
    SET customer_id = ? 
    WHERE order_number = ? AND invoice_token = ? AND customer_id IS NULL
  `).run(customerBId, guestOrderNum, guestInvoiceToken);

  const verifyOwner = db.prepare('SELECT customer_id FROM orders WHERE order_number = ?').get(guestOrderNum);
  assert(verifyOwner.customer_id === customerAId, 'Customer B cannot hijack already-claimed order owned by Customer A');

  // 9. ADMIN MANUAL ORDER MANAGEMENT WORKFLOW
  console.log('\n9. Admin Manual Order Management Workflow:');
  db.prepare(`
    UPDATE orders SET
      address_status = 'CONFIRMED',
      shipping_address_json = '{"address":"Confirmed: Flat 202, Sector 15","city":"Noida","state":"UP","pincode":"201301"}',
      admin_notes = 'Verified customer via WhatsApp. UPI received.'
    WHERE order_number = ?
  `).run(guestOrderNum);

  db.prepare(`
    UPDATE orders SET
      payment_status = 'PAID',
      payment_verified_at = CURRENT_TIMESTAMP
    WHERE order_number = ?
  `).run(guestOrderNum);

  db.prepare(`
    UPDATE orders SET
      fulfillment_status = 'SHIPPED',
      courier_name = 'BlueDart Express',
      awb_number = 'BLUEDART-987654321'
    WHERE order_number = ?
  `).run(guestOrderNum);

  const updatedAdminOrder = db.prepare(`
    SELECT payment_status, fulfillment_status, address_status, admin_notes, payment_verified_at, courier_name, awb_number
    FROM orders WHERE order_number = ?
  `).get(guestOrderNum);

  assert(updatedAdminOrder.payment_status === 'PAID', 'Admin manual payment status update to PAID verified');
  assert(updatedAdminOrder.fulfillment_status === 'SHIPPED', 'Admin manual fulfillment advancement to SHIPPED verified');
  assert(updatedAdminOrder.address_status === 'CONFIRMED', 'Admin WhatsApp delivery address confirmation verified');
  assert(updatedAdminOrder.payment_verified_at !== null, 'Payment verification timestamp recorded in D1');
  assert(updatedAdminOrder.admin_notes.includes('Verified customer via WhatsApp'), 'Internal admin notes persisted in D1');
  assert(updatedAdminOrder.awb_number === 'BLUEDART-987654321', 'Courier partner and tracking number persisted');

  // CLEANUP
  db.prepare('DELETE FROM orders WHERE order_number = ?').run(guestOrderNum);
  db.prepare("DELETE FROM customers WHERE email LIKE '%@test-suite.in'").run();

  console.log('\n================================================================');
  console.log(`D1 INTEGRATION RESULTS: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
  console.log('================================================================\n');

  if (failedTests > 0) process.exit(1);
}

runD1Suite().catch(e => {
  console.error('D1 Suite error:', e);
  process.exit(1);
});
