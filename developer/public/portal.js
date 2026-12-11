import { VisualContentEditor } from "./content-editor.js";

const categorySelect = document.getElementById("category-select");
const fileSelect = document.getElementById("file-select");
const sourceEditor = document.getElementById("source-editor");
const pageStatus = document.getElementById("page-status");
const editorStatus = document.getElementById("editor-status");
const submitButton = document.getElementById("submit-pr-button");
let currentFile = null;
let categories = [];
const visualEditor = new VisualContentEditor({
  root: document.getElementById("visual-editor"),
  sourceEditor,
  onChange: updateSubmitButton
});

function updateSubmitButton() {
  const hasUploads = visualEditor.getUploads(sourceEditor.value).length > 0;
  submitButton.disabled = !currentFile || (sourceEditor.value === currentFile.content && !hasUploads);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...options.headers
    }
  });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("error", isError);
}

async function loadFilesForCategory() {
  currentFile = null;
  sourceEditor.value = "";
  sourceEditor.disabled = true;
  submitButton.disabled = true;
  visualEditor.root.hidden = true;
  document.querySelector(".source-details").open = false;
  document.getElementById("refresh-visual-button").disabled = true;
  const category = categorySelect.value;
  const entry = categories.find(item => item.id === category);
  fileSelect.replaceChildren();
  if (!entry) {
    fileSelect.disabled = true;
    return;
  }
  entry.files.forEach(path => {
    const option = document.createElement("option");
    option.value = path;
    option.textContent = path;
    fileSelect.append(option);
  });
  fileSelect.disabled = false;
  setMessage(editorStatus, "Select a page and load its current source from GitHub.");
}

async function loadFile() {
  const category = categorySelect.value;
  const path = fileSelect.value;
  if (!category || !path) return;
  setMessage(editorStatus, "Loading page from GitHub…");
  try {
    currentFile = await api(`/api/file?category=${encodeURIComponent(category)}&path=${encodeURIComponent(path)}`);
    sourceEditor.value = currentFile.content;
    sourceEditor.disabled = false;
    visualEditor.load(currentFile.content, currentFile.path);
    document.getElementById("refresh-visual-button").disabled = false;
    updateSubmitButton();
    document.getElementById("pr-title").value = `Developer portal: update ${path}`;
    setMessage(editorStatus, `Loaded ${path} from ${currentFile.sha.slice(0, 8)}.`);
  } catch (error) {
    setMessage(editorStatus, error.message, true);
  }
}

async function submitPullRequest() {
  if (!currentFile) return;
  const title = document.getElementById("pr-title").value.trim();
  const description = document.getElementById("pr-description").value.trim();
  if (!title) {
    setMessage(pageStatus, "Add a pull request title first.", true);
    return;
  }
  if (!window.confirm(`Submit changes to ${currentFile.path} as a pull request? The site will not change until the PR is reviewed and merged.`)) {
    return;
  }
  submitButton.disabled = true;
  setMessage(pageStatus, "Creating a review pull request…");
  try {
    const result = await api("/api/pull-requests", {
      method: "POST",
      body: JSON.stringify({
        category: categorySelect.value,
        path: currentFile.path,
        baseSha: currentFile.sha,
        content: sourceEditor.value,
        uploads: visualEditor.getUploads(sourceEditor.value),
        title,
        description
      })
    });
    pageStatus.replaceChildren(
      document.createTextNode(`Pull request #${result.number} created: `)
    );
    const link = document.createElement("a");
    link.href = result.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Review it on GitHub";
    pageStatus.append(link);
  } catch (error) {
    setMessage(pageStatus, error.message, true);
  } finally {
    updateSubmitButton();
  }
}

async function initialize() {
  try {
    const [session, categoryData] = await Promise.all([
      api("/api/session"),
      api("/api/categories")
    ]);
    document.getElementById("account-name").textContent = `@${session.username}`;
    const githubStatus = document.getElementById("github-status");
    githubStatus.textContent = session.repositoryEditingAvailable ? "GitHub editor configured" : "GitHub App setup required";
    githubStatus.classList.toggle("ready", session.repositoryEditingAvailable);
    categories = categoryData;
    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.label;
      categorySelect.append(option);
    });
    await loadFilesForCategory();
  } catch (error) {
    setMessage(pageStatus, error.message, true);
  }
}

categorySelect.addEventListener("change", loadFilesForCategory);
document.getElementById("load-file-button").addEventListener("click", loadFile);
document.getElementById("submit-pr-button").addEventListener("click", submitPullRequest);
sourceEditor.addEventListener("input", () => {
  visualEditor.sourceEdited();
  updateSubmitButton();
});
document.getElementById("refresh-visual-button").addEventListener("click", () => {
  if (!currentFile) return;
  visualEditor.load(sourceEditor.value, currentFile.path);
  setMessage(editorStatus, "Visual editor refreshed from the source currently in the editor.");
  updateSubmitButton();
});
document.getElementById("logout-button").addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST", body: "{}" });
  } finally {
    window.location.assign("/");
  }
});
initialize();
