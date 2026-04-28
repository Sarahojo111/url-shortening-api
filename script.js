const shortenForm = document.getElementById("shortenForm");
const urlInput = document.getElementById("urlInput");
const urlError = document.getElementById("urlError");
const resultsList = document.getElementById("resultsList");

const STORAGE_KEY = "shortly_links";

let links = [];

function setErrorState(show) {
  urlInput.classList.toggle("is-invalid", show);
  urlError.classList.toggle("is-visible", show);
}

function persistLinks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
}

function loadLinks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) {
      links = saved;
    }
  } catch {
    links = [];
  }
}

function createResultItem(linkItem) {
  const item = document.createElement("li");
  item.className = "result-item";

  const original = document.createElement("p");
  original.className = "result-original";
  original.textContent = linkItem.original;

  const short = document.createElement("p");
  short.className = "result-short";
  short.textContent = linkItem.short;

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "result-copy-btn";
  copyBtn.textContent = "Copy";
  copyBtn.dataset.short = linkItem.short;

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(linkItem.short);
      document.querySelectorAll(".result-copy-btn").forEach((btn) => {
        btn.classList.remove("copied");
        btn.textContent = "Copy";
      });
      copyBtn.classList.add("copied");
      copyBtn.textContent = "Copied!";
    } catch {
      copyBtn.textContent = "Failed";
    }
  });

  item.append(original, short, copyBtn);
  return item;
}

function renderLinks() {
  resultsList.innerHTML = "";
  links.forEach((linkItem) => {
    resultsList.appendChild(createResultItem(linkItem));
  });
}

async function shortenUrl(url) {
  const response = await fetch("https://cleanuri.com/api/v1/shorten", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ url }),
  });

  if (!response.ok) {
    throw new Error("Could not shorten URL");
  }

  const data = await response.json();

  if (!data.result_url) {
    throw new Error("No shortened URL returned");
  }

  return data.result_url;
}

shortenForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const rawUrl = urlInput.value.trim();
  if (!rawUrl) {
    setErrorState(true);
    return;
  }

  setErrorState(false);

  const submitButton = shortenForm.querySelector(".shorten-submit-btn");
  const previousText = submitButton.textContent;
  submitButton.disabled = true;
  submitButton.textContent = "Shortening...";

  try {
    const shortUrl = await shortenUrl(rawUrl);
    links.unshift({
      original: rawUrl,
      short: shortUrl,
    });
    persistLinks();
    renderLinks();
    shortenForm.reset();
  } catch {
    setErrorState(true);
    urlError.textContent = "Unable to shorten link right now";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = previousText;
    if (!urlInput.value.trim()) {
      urlError.textContent = "Please add a link";
    }
  }
});

loadLinks();
renderLinks();
