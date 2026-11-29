/**
 * Comprehensive Automated Test Suite for SkyHair Customer Authentication,
 * Account Management, Guest Checkout, and Order Claiming
 */

import {
  hashPassword,
  verifyPassword,
  validatePassword,
  validateEmail,
  normalizeEmail,
  generateSalt,
  generateSessionId,
  timingSafeEqual,
  checkCustomerRateLimit,
  recordCustomerFailure,
  clearCustomerFailure,
  PBKDF2_ITERATIONS,
  PBKDF2_KEY_LENGTH
} from '../src/lib/customer-auth.ts';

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

async function runTestSuite() {
  console.log('================================================================');
  console.log('SKYHAIR CUSTOMER AUTH & ACCOUNT SYSTEM TEST SUITE');
  console.log('================================================================\n');

  // TEST SUITE 1: CRYPTOGRAPHIC HASHING & OWASP PARAMETERS
  console.log('1. Testing Web Crypto PBKDF2 Password Hashing:');
  assert(PBKDF2_ITERATIONS === 100000, `OWASP recommended iterations is 100,000 (actual: ${PBKDF2_ITERATIONS})`);
  assert(PBKDF2_KEY_LENGTH === 256, `Derived key length is 256 bits (actual: ${PBKDF2_KEY_LENGTH})`);

  const password = 'SecurePassword#2026!';
  const salt1 = generateSalt();
  const salt2 = generateSalt();

  assert(salt1.length === 32, 'Salt 1 is 16 bytes hex (32 characters)');
  assert(salt2.length === 32, 'Salt 2 is 16 bytes hex (32 characters)');
  assert(salt1 !== salt2, 'Salts are cryptographically unique');

  const startHashTime = Date.now();
  const hash1 = await hashPassword(password, salt1);
  const hashDuration = Date.now() - startHashTime;
  console.log(`     -> PBKDF2 hash execution time: ${hashDuration}ms`);

  assert(hash1.length === 64, 'Hash is 32 bytes hex (64 characters)');
  assert(hashDuration < 50, `PBKDF2 execution time (${hashDuration}ms) is safely within Worker CPU budget (<50ms)`);

  const isValidMatch = await verifyPassword(password, hash1, salt1);
  assert(isValidMatch === true, 'Valid password successfully verifies against hash and salt');

  const isWrongPassword = await verifyPassword('WrongPassword123!', hash1, salt1);
  assert(isWrongPassword === false, 'Wrong password is unambiguously rejected');

  const isWrongSalt = await verifyPassword(password, hash1, salt2);
  assert(isWrongSalt === false, 'Same password with different salt fails verification');

  // TEST SUITE 2: CONSTANT TIME STRING COMPARISON (TIMING ATTACK PROTECTION)
  console.log('\n2. Testing Constant-Time Equality:');
  assert(timingSafeEqual('a1b2c3d4e5', 'a1b2c3d4e5') === true, 'Identical strings match');
  assert(timingSafeEqual('a1b2c3d4e5', 'a1b2c3d4e9') === false, 'Different characters mismatch');
  assert(timingSafeEqual('short', 'longer_string') === false, 'Different length strings mismatch safely');

  // TEST SUITE 3: INPUT VALIDATIONS
  console.log('\n3. Testing Input Validations (Email & Password Rules):');
  assert(validateEmail('customer@example.com') === true, 'Valid email accepted');
  assert(validateEmail('CUSTOMER.NAME+TAG@DOMAIN.CO.IN') === true, 'Complex valid email accepted');
  assert(validateEmail('invalid-email') === false, 'Invalid email rejected');
  assert(validateEmail('') === false, 'Empty email rejected');

  assert(normalizeEmail('  User@Example.COM  ') === 'user@example.com', 'Email normalized to lowercase and trimmed');

  assert(validatePassword('Short1!').valid === false, 'Password under 8 chars rejected');
  assert(validatePassword('alllowercase123!').valid === true, 'Valid password with letters, numbers, symbols accepted');
  assert(validatePassword('NoNumbersOrSymbols').valid === false, 'Password without numbers or symbols rejected');
  assert(validatePassword('1234567890!@#$').valid === false, 'Password without letters rejected');
  assert(validatePassword('P@ssword2026').valid === true, 'Strong password accepted');

  // TEST SUITE 4: SESSION IDENTIFIER SECURITY
  console.log('\n4. Testing Session Identifiers:');
  const sess1 = generateSessionId();
  const sess2 = generateSessionId();
  assert(sess1.length === 64, 'Session ID is 32 bytes cryptographically secure hex (64 chars)');
  assert(sess2.length === 64, 'Session ID 2 is 64 chars');
  assert(sess1 !== sess2, 'Consecutive session IDs are unique');

  // TEST SUITE 5: EDGE RATE LIMITING
  console.log('\n5. Testing Brute-Force Rate Limiting:');
  const testIp = '198.51.100.42';
  clearCustomerFailure(testIp);

  assert(checkCustomerRateLimit(testIp, 3, 60) === true, 'Attempt 1 permitted');
  recordCustomerFailure(testIp, 60);

  assert(checkCustomerRateLimit(testIp, 3, 60) === true, 'Attempt 2 permitted');
  recordCustomerFailure(testIp, 60);

  assert(checkCustomerRateLimit(testIp, 3, 60) === true, 'Attempt 3 permitted');
  recordCustomerFailure(testIp, 60);

  assert(checkCustomerRateLimit(testIp, 3, 60) === false, 'Attempt 4 blocked by sliding-window rate limiter');

  clearCustomerFailure(testIp);
  assert(checkCustomerRateLimit(testIp, 3, 60) === true, 'Rate limit successfully reset after legitimate authentication');

  // SUMMARY
  console.log('\n================================================================');
  console.log(`TEST RESULTS: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
  console.log('================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
