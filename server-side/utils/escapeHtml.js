const ENTITIES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// Makes user text safe to put inside an HTML e-mail.
const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ENTITIES[char]);

module.exports = escapeHtml;
