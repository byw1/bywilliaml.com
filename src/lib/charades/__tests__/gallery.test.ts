import assert from "node:assert/strict";
import test from "node:test";
import { DECK_PAGE, decodePayload, QR_PAYLOAD_LIMIT } from "../deck.ts";
import { GALLERY, galleryDecks } from "../gallery.ts";

test("every gallery deck builds, is playable and has a unique slug and name", async () => {
  const decks = await galleryDecks();
  assert.equal(decks.length, GALLERY.length);
  assert.equal(new Set(decks.map((d) => d.slug)).size, decks.length);
  assert.equal(new Set(decks.map((d) => d.deck.id)).size, decks.length);
  for (const d of decks) {
    assert.ok(d.deck.cards.length >= 30, `${d.slug} has ${d.deck.cards.length} cards`);
    assert.equal(d.deck.cards.length, d.cards.length, `${d.slug} has a duplicate card`);
    assert.equal(d.deck.emoji, d.emoji);
  }
});

test("each deck fits one QR code, link included", async () => {
  for (const d of await galleryDecks()) {
    assert.ok(d.link.startsWith(`${DECK_PAGE}?d=D1.`));
    assert.ok(d.payload.length <= QR_PAYLOAD_LIMIT, `${d.slug} is ${d.payload.length} characters`);
  }
});

test("payloads decode back to the deck, and ids are the same on every build", async () => {
  const [first, second] = [await galleryDecks(), await galleryDecks()];
  for (const [i, d] of first.entries()) {
    assert.deepEqual(await decodePayload(d.link), d.deck);
    assert.equal(second[i].payload, d.payload);
  }
});
