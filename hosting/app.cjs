// Pornirea site-ului pe Hostico („Application startup file” din cPanel → Setup Node.js App).
// Publicarea (.github/workflows/publicare.yml) urcă tot site-ul într-o singură arhivă, actualizare/site.tar.gz.
// La pornire, dacă e o arhivă nouă, o despachetează alături și înlocuiește dintr-o mișcare .next și public,
// apoi pornește site-ul. Fără arhivă nouă, pornește direct, ca înainte.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const dir = __dirname;
const act = path.join(dir, "actualizare");
const arhiva = path.join(act, "site.tar.gz");

function actualizeaza() {
  const lucru = path.join(act, `lucru-${process.pid}.tar.gz`);
  try {
    fs.renameSync(arhiva, lucru); // o ia un singur proces, chiar dacă pornesc două deodată
  } catch {
    return;
  }
  const nou = path.join(act, "nou");
  const vechi = path.join(act, `vechi-${Date.now()}`);
  try {
    fs.rmSync(nou, { recursive: true, force: true });
    fs.mkdirSync(nou, { recursive: true });
    execFileSync("tar", ["-xzf", lucru, "-C", nou]);
    fs.mkdirSync(vechi, { recursive: true });

    for (const nume of fs.readdirSync(nou)) {
      const tinta = path.join(dir, nume);
      if (fs.existsSync(tinta)) fs.renameSync(tinta, path.join(vechi, nume));
      fs.renameSync(path.join(nou, nume), tinta);
    }

    // ce era în public pe server, dar nu vine din site (pus de altcineva), se păstrează
    const pubVechi = path.join(vechi, "public");
    const pubNou = path.join(dir, "public");
    if (fs.existsSync(pubVechi))
      for (const nume of fs.readdirSync(pubVechi))
        if (!fs.existsSync(path.join(pubNou, nume))) fs.renameSync(path.join(pubVechi, nume), path.join(pubNou, nume));

    console.log(`Actualizare aplicată (${new Date().toISOString()})`);
  } catch (e) {
    console.error("Actualizarea nu s-a putut aplica, pornesc ce era:", e);
    // pune la loc ce apucase să mute
    try {
      if (fs.existsSync(vechi))
        for (const nume of fs.readdirSync(vechi)) {
          const tinta = path.join(dir, nume);
          if (!fs.existsSync(tinta)) fs.renameSync(path.join(vechi, nume), tinta);
        }
    } catch {}
    fs.rmSync(lucru, { force: true });
    return; // la eșec, versiunea veche mutată rămâne în actualizare/vechi-*, ca să se poată verifica
  }
  fs.rmSync(lucru, { force: true });
  // curățenie: versiunile vechi și resturile despachetării
  for (const nume of fs.readdirSync(act))
    if (nume.startsWith("vechi-") || nume === "nou")
      fs.rmSync(path.join(act, nume), { recursive: true, force: true });
}

if (fs.existsSync(arhiva)) actualizeaza();

import("./server.js");
