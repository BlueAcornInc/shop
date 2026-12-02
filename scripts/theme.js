// Let normal HTTP validation pick up published authoring changes between page views.
const response = await fetch('/theme.json');
if (response.ok) {
  const { data = [] } = await response.json();
  for (const { key, value } of data) {
    if (key?.startsWith('--')) document.documentElement.style.setProperty(key.trim(), value);
  }
}
