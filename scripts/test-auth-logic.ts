
import { validatePasswordStrength } from '../src/lib/auth-utils';

console.log('Running Password Strength Validation Tests...\n');

const testCases = [
    { password: 'password', expected: false, desc: 'Simple password' },
    { password: 'Password1', expected: false, desc: 'Missing special char' },
    { password: 'Password!', expected: false, desc: 'Missing number' },
    { password: 'password1!', expected: false, desc: 'Missing uppercase' },
    { password: 'PASSWORD1!', expected: false, desc: 'Missing lowercase' },
    { password: 'Pass1!', expected: false, desc: 'Too short' },
    { password: 'Password1!', expected: true, desc: 'Valid password' },
    { password: 'Correct-Battery-Staple-99!', expected: true, desc: 'Valid long password' }
];

let passed = 0;
let failed = 0;

testCases.forEach(({ password, expected, desc }) => {
    const result = validatePasswordStrength(password);
    if (result.valid === expected) {
        console.log(`[PASS] ${desc}: "${password}" -> ${result.valid}`);
        passed++;
    } else {
        console.error(`[FAIL] ${desc}: "${password}" -> Expected ${expected}, got ${result.valid} (${result.message})`);
        failed++;
    }
});

console.log(`\nTests Completed: ${passed} Passed, ${failed} Failed.`);

if (failed > 0) {
    process.exit(1);
}
