import { decode, encode, isValidMorse } from '../src/index.js';

const morse = encode('Hello world');
console.log(morse); // .... . .-.. .-.. --- / .-- --- .-. .-.. -..
console.log(decode(morse)); // HELLO WORLD
console.log(isValidMorse(morse)); // true
