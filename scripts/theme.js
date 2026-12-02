// Let normal HTTP validation pick up published authoring changes between page views.
const response = await fetch('/theme.json');
if (response.ok) {
  const { data = [] } = await response.json();
  data.forEach(({ key, value }) => {
    if (key?.startsWith('--')) document.documentElement.style.setProperty(key.trim(), value);
  });
}
