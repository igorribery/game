// O botão padrão: um componente só, usado por todas as telas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { button, stepper, toggle } from "../../client/src/novo/ui.js";

const DIR = "client/src/novo/";

test("a button says its kind and size, and never both chosen and off by accident", () => {
  assert.equal(button("Criar", "make-go", "make", { kind: "main", size: "big" }), '<button class="btn main big" data-key="make-go" data-do="make">Criar</button>');
  assert.equal(button("Sair", "train", "train", { kind: "danger", off: true, attrs: 'title="x"' }), '<button class="btn danger" data-key="train" data-do="train" title="x" disabled>Sair</button>');
  assert.equal(button("Vender", "sell", "sell", { wide: true }), '<button class="btn wide" data-key="sell" data-do="sell">Vender</button>');
});

test("a choice tells its state to the reader and does not look like the main action", () => {
  const on = toggle(true, "Itens", "tab-items", "tab"), off = toggle(false, "Materiais", "tab-materials", "tab");
  assert.match(on, /aria-pressed="true"/);
  assert.match(off, /aria-pressed="false"/);
  assert.doesNotMatch(on + off, /\bmain\b/);
});

test("the stepper keeps its two buttons and the field", () => {
  const html = stepper("count", "count", 3, 9);
  assert.equal(html.match(/<button class="btn/g)!.length, 2);
  assert.match(html, /max="9" value="3"/);
});

test("no screen draws a button by hand, and the page only uses the known looks", () => {
  for (const file of readdirSync(DIR).filter((name) => name.endsWith(".ts") && name !== "ui.ts")) {
    assert.doesNotMatch(readFileSync(DIR + file, "utf8"), /class="btn/, file);
  }
  const looks = [...readFileSync("public/novo.html", "utf8").matchAll(/class="btn([^"]*)"/g)].flatMap(([, more]) => more.split(" ").filter(Boolean));
  assert.deepEqual(looks.filter((look) => !["main", "danger", "big", "small", "wide"].includes(look)), []);
});
