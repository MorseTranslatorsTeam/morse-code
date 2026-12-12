import { decode, encode, getProfile, isValidMorse } from '../src/index.js';

const morse = encode('Hello world');
console.log(morse); // .... . .-.. .-.. --- / .-- --- .-. .-.. -..
console.log(decode(morse)); // HELLO WORLD
console.log(isValidMorse(morse)); // true

const spanish = getProfile('spanish');
console.log(spanish?.id); // spanish
console.log(encode('Mañana', { profile: 'spanish' })); // -- .- --.-- .- -. .-
console.log(decode('--.--', { profile: 'spanish' })); // Ñ
