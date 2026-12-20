
export function prettyName(name) {
  return name.replace(/_/g, " ");
}

export function percent(value) {
  return (value * 100).toFixed(1) + "%";
}

export function formatDate(text) {
  if (!text.endsWith("Z")) text = text + "Z";
  return new Date(text).toLocaleString();
}