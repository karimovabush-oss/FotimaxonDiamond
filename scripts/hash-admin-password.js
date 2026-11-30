import { createInterface, emitKeypressEvents } from "node:readline";
import { hashAdminPassword } from "../server/auth/password.js";

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error("Run this command in a terminal so the password can be entered without echo.");
  process.exit(1);
}

const input = createInterface({ input: process.stdin, output: process.stdout });
const stdin = process.stdin;
let password = "";
let finished = false;
emitKeypressEvents(stdin, input);

function cleanUp() {
  stdin.setRawMode(false);
  stdin.pause();
  input.close();
}

function onKeypress(_character, key = {}) {
  if (key.ctrl && key.name === "c") {
    finished = true;
    cleanUp();
    process.stdout.write("\nCancelled.\n");
    process.exit(130);
  }
  if (key.name === "return") {
    if (finished) return;
    finished = true;
    cleanUp();
    process.stdout.write("\n");
    hashAdminPassword(password)
      .then((hash) => {
        process.stdout.write(`ADMIN_PASSWORD_HASH=${hash}\n`);
        process.stdout.write("Copy this value directly into the server's secret manager. Do not commit it.\n");
      })
      .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
      });
    return;
  }
  if (key.name === "backspace") password = password.slice(0, -1);
  else if (typeof _character === "string" && _character.length === 1 && !key.ctrl && !key.meta) password += _character;
}

process.stdout.write("Admin password (minimum 12 characters; input hidden): ");
stdin.setRawMode(true);
stdin.setEncoding("utf8");
stdin.resume();
stdin.on("keypress", onKeypress);
