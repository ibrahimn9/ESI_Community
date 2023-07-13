// Notifications are shown as text. Older ones were saved with HTML tags:
// the tags are dropped instead of being rendered.
const plainText = (value = "") =>
  String(value)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

export default plainText;
