const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("src/partners.js", "utf8");

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attributes = {}; this.style = {}; this.classList = { add: name => { this.className = (this.className + " " + name).trim(); } }; }
  append(...nodes) { this.children.push(...nodes); }
  setAttribute(name, value) { this.attributes[name] = value; }
}
function environment(config) {
  const document = {
    readyState: "loading",
    createElement: tag => new Node(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  };
  const window = { PREZZOSPESA_PARTNER_CONFIG: config };
  const context = { window, document, navigator: { onLine: true }, URL, console, setTimeout, clearTimeout };
  vm.runInNewContext(source, context);
  return window;
}
const defaults = environment(undefined).PREZZOSPESA_PARTNER_CONFIG;
for (const slot of Object.values(defaults.AFFILIATE_SLOTS)) {
  assert.equal(slot.enabled, false, "all affiliate slots must start disabled");
  for (const partner of slot.partners) assert.equal(partner.enabled, false, "example partners must start disabled");
}
assert.equal(defaults.SPONSORED_OFFERS.length, 0);
assert.equal(defaults.LOCAL_PARTNERS.length, 0);
assert.equal(defaults.DISPLAY_ADS.enabled, false);

const configured = {
  AFFILIATE_SLOTS: {
    basket: { enabled: true, title: "Test", description: "Test partner", partners: [
      { id: "unsafe", name: "Unsafe", enabled: true, url: "javascript:alert(1)" },
      { id: "safe", name: "Safe", enabled: true, url: "https://partner.example/track", badge: "Affiliazione", cta: "Vai" }
    ] }
  },
  SPONSORED_OFFERS: [],
  LOCAL_PARTNERS: [],
  DISPLAY_ADS: { enabled: false, slots: {} }
};
const api = environment(configured).PrezzoSpesaPartners;
const target = new Node("div");
assert.equal(api.appendAffiliate(target, "basket"), true);
const link = target.children[0].children.find(node => node.tagName === "a");
assert.equal(link.href, "https://partner.example/track");
assert.equal(link.rel, "sponsored noopener noreferrer");
assert.equal(link.target, "_blank");
assert.equal(api.appendAffiliate(new Node("div"), "missing"), false);

const app = fs.readFileSync("src/app.js", "utf8");
const plate = fs.readFileSync("src/piatto.js", "utf8");
const css = fs.readFileSync("src/style.css", "utf8");
assert.match(app, /appendSponsoredOffers\(root\)/);
assert.match(app, /appendOfferLink\(actions,item\)/);
assert.match(app, /appendOfferLink\(li,\{name:item\.name\}\)/);
assert.match(app, /appendBasketSlots\(root,city\)/);
assert.match(app, /appendLocalPartner\(root,data\.city\)/);
assert.match(plate, /appendRecipeSlots\(summary/);
assert.match(css, /@media\(min-width:360px\) and \(max-width:430px\)/);
assert.match(source, /requestIdleCallback/);
assert.match(source, /navigator\.onLine/);
assert.match(source, /link\.rel="sponsored noopener noreferrer"/);
console.log("Partner slots, opt-in defaults, safe links, page hooks and mobile rules: OK");
