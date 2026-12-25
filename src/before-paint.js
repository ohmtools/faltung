{
  const { documentElement: root } = document;
  root.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches);
  let stored;
  try {
    stored = localStorage.getItem("faltung-locale");
  } catch {}
  const known = ["de", "en"];
  const ofDevice = navigator.languages.map((tag) => tag.split("-")[0].toLowerCase());
  root.lang = [stored, ...ofDevice].find((language) => known.includes(language)) ?? "en";
}
