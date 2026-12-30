// Gift orders: the buyer ticks "Ye gift hai" at checkout and can write a
// short message for the card. The shop then packs the parcel without the
// bill or any price, and writes the message on a card.

export const GIFT_MESSAGE_MAX = 200;

/** { message } for a gift order, or null. Shared by checkout (browser) and the order API. */
export function tidyGift(raw) {
  if (!raw || raw.on !== true) return null;
  const message = String(raw.message || "")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, GIFT_MESSAGE_MAX);
  return { message };
}
