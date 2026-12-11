const fieldSets = {
  show: [
    ["title", "Title", "text", true],
    ["anchor", "Page anchor", "text"],
    ["status", "Status", "text"],
    ["description", "Description", "textarea", true],
    ["collaboration", "Collaboration note", "text"],
    ["linkText", "Button text", "text"],
    ["linkUrl", "Button link", "url"],
    ["image", "Poster / logo", "image", true],
    ["characterImage", "Character artwork", "image"]
  ],
  book: [
    ["title", "Title", "text", true],
    ["anchor", "Page anchor", "text"],
    ["status", "Status", "text"],
    ["description", "Description", "textarea", true],
    ["linkText", "Button text", "text"],
    ["linkUrl", "Button link", "url"],
    ["image", "Cover / logo", "image", true]
  ],
  game: [
    ["title", "Title", "text", true],
    ["tag", "Category label", "text"],
    ["description", "Description", "textarea", true],
    ["linkUrl", "Game link", "url"],
    ["image", "Game logo", "image"],
    ["emoji", "Emoji icon (if no logo)", "text"],
    ["inlineLinkText", "Description link text", "text"],
    ["inlineLinkUrl", "Description link URL", "url"],
    ["inlineLinkSuffix", "Text after description link", "text"]
  ],
  social: [
    ["title", "Name", "text", true],
    ["handle", "Handle", "text"],
    ["description", "Description", "textarea"],
    ["linkUrl", "Profile / channel link", "url"],
    ["image", "Logo", "image", true]
  ],
  homeFeature: [
    ["title", "Title", "text", true],
    ["status", "Status", "text"],
    ["linkUrl", "Page link", "url"],
    ["image", "Poster / cover", "image", true]
  ],
};

const kindNames = {
  show: "show",
  book: "book",
  game: "game",
  social: "social",
  homeFeature: "featured item"
};

function textAt(root, selector) {
  return root.querySelector(selector)?.textContent.trim() || "";
}

function imageAt(root, selector) {
  return root.querySelector(selector)?.getAttribute("src") || "";
}

function safeLink(value) {
  const link = value.trim();
  if (!link || (link.startsWith("/") && !link.startsWith("//")) || link.startsWith("#")) return link;
  try {
    const url = new URL(link);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? link : "";
  } catch {
    return "";
  }
}

function safeImage(value) {
  const image = value.trim();
  if (!image) return "";
  if (image.startsWith("/assets/") && !image.startsWith("//")) return image;
  try {
    const url = new URL(image);
    return url.origin === "https://twechon.com" && url.pathname.startsWith("/assets/") ?
      `${url.pathname}${url.search}` : "";
  } catch {
    return "";
  }
}

function slug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "new-item";
}

function statusClass(value) {
  const status = value.toLowerCase();
  if (status.includes("development")) return "status-development";
  if (status.includes("ongoing")) return "status-ongoing";
  if (status.includes("complete") || status.includes("finished")) return "status-finished";
  return "status-tba";
}

function outerItem(root, kind) {
  if (kind === "show" || kind === "book" || kind === "social") {
    return root.closest(".reveal, .fade-up") || root;
  }
  return root;
}

function getGroups(doc, filePath) {
  const page = doc.querySelector(".page") || doc.body;
  const groups = [];
  const addGroup = (label, kind, container, selector) => {
    if (!container) return;
    const roots = [...container.querySelectorAll(selector)];
    if (roots.length) {
      groups.push({
        label,
        kind,
        container,
        selector,
        records: roots.map(root => ({ kind, root, wrapper: outerItem(root, kind), uploads: [] }))
      });
    }
  };

  if (filePath === "Shows/index.html") {
    addGroup("Shows", "show", page, ".show-column");
  } else if (filePath === "Books/index.html") {
    addGroup("Books", "book", page, ".show-column");
  } else if (filePath === "Games/index.html") {
    addGroup("Games", "game", page, ".game-column");
  } else if (filePath === "Socials/index.html") {
    addGroup("Social accounts", "social", doc.querySelector(".socials-list"), ".social-row-card");
    addGroup("Channels", "social", doc.querySelector(".channels-list"), ".channel-row-card");
  } else if (filePath === "Home/index.html") {
    for (const grid of doc.querySelectorAll(".home-shows-grid")) {
      const label = grid.closest("section")?.querySelector("h2")?.textContent.trim() || "Featured items";
      addGroup(label, "homeFeature", grid, ".home-show-btn");
    }
  }
  return groups;
}

function readRecord(record) {
  const { root, kind } = record;
  const image = kind === "show" || kind === "book" ? imageAt(root, ".show-poster img") :
    kind === "game" ? imageAt(root, ".game-icon-fallback img") :
    kind === "social" ? imageAt(root, "img") :
    kind === "homeFeature" ? imageAt(root, "img") : "";

  if (kind === "show" || kind === "book") {
    const link = root.querySelector(".show-watch-link");
    return {
      title: textAt(root, ".show-title"),
      anchor: root.id || "",
      status: textAt(root, ".status-badge"),
      description: root.querySelector(".show-info > p")?.textContent.trim() || "",
      collaboration: textAt(root, ".collab-tag"),
      linkText: link?.textContent.trim() || "",
      linkUrl: link?.getAttribute("href") || "",
      image,
      characterImage: imageAt(root, ".show-character img")
    };
  }
  if (kind === "game") {
    const description = root.querySelector(".game-desc");
    const link = description?.querySelector("a");
    let before = description?.textContent || "";
    let after = "";
    if (link && description) {
      before = "";
      let foundLink = false;
      for (const node of description.childNodes) {
        if (node === link) {
          foundLink = true;
          continue;
        }
        if (foundLink) after += node.textContent;
        else before += node.textContent;
      }
    }
    const titleLink = root.querySelector(".game-title a");
    return {
      title: textAt(root, ".game-title"),
      tag: textAt(root, ".game-tag"),
      description: before.trim(),
      linkUrl: root.matches("a") ? root.getAttribute("href") || "" : titleLink?.getAttribute("href") || "",
      image,
      emoji: root.querySelector(".game-icon-fallback")?.textContent.trim() || "🎮",
      inlineLinkText: link?.textContent.trim() || "",
      inlineLinkUrl: link?.getAttribute("href") || "",
      inlineLinkSuffix: after.trim()
    };
  }
  if (kind === "social") {
    return {
      title: textAt(root, ".social-row-card-name, .channel-row-card-name"),
      handle: textAt(root, ".social-row-card-handle, .channel-row-card-handle"),
      description: textAt(root, ".social-row-card-desc, .channel-row-card-desc"),
      linkUrl: root.getAttribute("href") || "",
      image
    };
  }
  if (kind === "homeFeature") {
    return {
      title: textAt(root, ".home-show-btn-name"),
      status: textAt(root, ".home-show-btn-sub"),
      linkUrl: root.getAttribute("href") || "",
      image
    };
  }
  return {};
}

function element(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setImage(root, selector, source, alt, doc) {
  let image = root.querySelector(selector);
  if (!source) {
    image?.remove();
    return;
  }
  if (!image) {
    const container = root.querySelector(selector.split(" ")[0]);
    if (!container) return;
    image = doc.createElement("img");
    container.append(image);
  }
  image.setAttribute("src", source);
  image.setAttribute("alt", alt);
}

function updateRecord(record, values, doc) {
  const { root, kind } = record;
  const title = values.title.trim();
  const linkUrl = safeLink(values.linkUrl || "");
  const image = safeImage(values.image || "");
  if ((kind === "show" || kind === "book")) {
    root.id = slug(values.anchor || title);
    root.querySelector(".show-title").textContent = title;
    const info = root.querySelector(".show-info");
    let status = info.querySelector(".status-badge");
    if (values.status.trim()) {
      if (!status) {
        status = element(doc, "span", "status-badge");
        const titleNode = info.querySelector(".show-title");
        titleNode.after(status);
      }
      status.className = `status-badge ${statusClass(values.status)}`;
      const dot = element(doc, "span", "dot");
      status.replaceChildren(dot, doc.createTextNode(values.status.trim()));
    } else {
      status?.remove();
    }
    let collaboration = info.querySelector(".collab-tag");
    if (values.collaboration?.trim()) {
      if (!collaboration) {
        collaboration = element(doc, "span", "collab-tag");
        info.querySelector(".show-title").after(collaboration);
      }
      collaboration.textContent = values.collaboration.trim();
    } else {
      collaboration?.remove();
    }
    info.querySelector("p").textContent = values.description.trim();
    setImage(root, ".show-poster img", image || "/assets/twechon.png", title, doc);
    const watchLink = info.querySelector(".show-watch-link");
    if (linkUrl) {
      if (!watchLink) {
        const link = element(doc, "a", "show-watch-link");
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        info.append(link);
      }
      const link = info.querySelector(".show-watch-link");
      link.href = linkUrl;
      link.textContent = values.linkText.trim() || `Open ${title}`;
    } else {
      watchLink?.remove();
    }
    if (kind === "show" && values.characterImage) {
      let character = root.querySelector(".show-character");
      if (!character) {
        character = element(doc, "div", "show-character");
        root.append(character);
      }
      setImage(root, ".show-character img", safeImage(values.characterImage), `${title} character artwork`, doc);
    } else {
      root.querySelector(".show-character")?.remove();
    }
    return;
  }
  if (kind === "game") {
    const titleNode = root.querySelector(".game-title");
    const titleLink = titleNode.querySelector("a");
    if (titleLink) {
      titleLink.textContent = title;
      if (linkUrl) titleLink.href = linkUrl;
      else titleLink.removeAttribute("href");
    } else {
      titleNode.textContent = title;
    }
    if (root.matches("a")) {
      if (linkUrl) root.href = linkUrl;
      else root.removeAttribute("href");
    }
    root.querySelector(".game-tag").textContent = values.tag.trim();
    const description = root.querySelector(".game-desc");
    description.replaceChildren(doc.createTextNode(values.description.trim()));
    const inlineUrl = safeLink(values.inlineLinkUrl || "");
    if (values.inlineLinkText.trim() && inlineUrl) {
      description.append(doc.createTextNode(" "));
      const inlineLink = element(doc, "a", "", values.inlineLinkText.trim());
      inlineLink.href = inlineUrl;
      inlineLink.target = "_blank";
      inlineLink.rel = "noopener noreferrer";
      description.append(inlineLink);
      if (values.inlineLinkSuffix.trim()) {
        const suffix = values.inlineLinkSuffix.trim();
        description.append(doc.createTextNode(/^[,.;:!?]/.test(suffix) ? suffix : ` ${suffix}`));
      }
    }
    const icon = root.querySelector(".game-icon-fallback");
    if (image) {
      icon.replaceChildren(element(doc, "img"));
      setImage(root, ".game-icon-fallback img", image, title, doc);
    } else {
      icon.textContent = values.emoji.trim() || "🎮";
    }
    return;
  }
  if (kind === "social") {
    root.querySelector(".social-row-card-name, .channel-row-card-name").textContent = title;
    root.querySelector(".social-row-card-handle, .channel-row-card-handle").textContent = values.handle.trim();
    root.querySelector(".social-row-card-desc, .channel-row-card-desc").textContent = values.description.trim();
    if (linkUrl) root.href = linkUrl;
    else root.removeAttribute("href");
    setImage(root, "img", image || "/assets/twechon.png", title, doc);
    return;
  }
  if (kind === "homeFeature") {
    root.querySelector(".home-show-btn-name").textContent = title;
    root.querySelector(".home-show-btn-sub").textContent = values.status.trim();
    if (linkUrl) root.href = linkUrl;
    else root.removeAttribute("href");
  }
}

function emptyValues(kind) {
  const values = Object.fromEntries(fieldSets[kind].map(([key]) => [key, ""]));
  values.title = `New ${kindNames[kind]}`;
  if (kind === "show" || kind === "book") values.status = "In Development";
  if (kind === "game") values.emoji = "🎮";
  if (kind === "homeFeature") values.status = "In Development";
  return values;
}

export class VisualContentEditor {
  constructor({ root, sourceEditor, onChange }) {
    this.root = root;
    this.sourceEditor = sourceEditor;
    this.onChange = onChange;
    this.groupsRoot = root.querySelector("#visual-groups");
    this.dialog = document.getElementById("entry-dialog");
    this.form = document.getElementById("entry-form");
    this.fieldsRoot = document.getElementById("entry-fields");
    this.pendingUploads = new Map();
    this.current = null;
    this.source = "";
    this.filePath = "";
    this.doc = null;
    document.getElementById("close-entry-dialog").addEventListener("click", () => this.dialog.close());
    document.getElementById("cancel-entry-dialog").addEventListener("click", () => this.dialog.close());
    this.form.addEventListener("submit", event => this.saveDraft(event));
  }

  load(source, filePath) {
    this.source = source;
    this.filePath = filePath;
    this.doc = new DOMParser().parseFromString(source, "text/html");
    this.pendingUploads.clear();
    this.groups = getGroups(this.doc, filePath);
    this.root.hidden = false;
    this.groupsRoot.replaceChildren();
    const supported = this.groups.length > 0;
    document.getElementById("visual-page-title").textContent = supported ? "Visual content editor" : "No visual editor for this page";
    document.getElementById("visual-page-hint").textContent = supported ?
      "Edit cards, upload artwork, and reorder entries. Changes are submitted as a review pull request." :
      "Use the advanced HTML editor below for this page.";
    this.groups.forEach(group => this.renderGroup(group));
    if (!supported) {
      const message = element(document, "p", "empty-group", "This page can still be edited in the advanced source editor.");
      this.groupsRoot.append(message);
    }
  }

  sourceEdited() {
    document.getElementById("visual-page-hint").textContent = "The source has manual edits. Refresh the visual editor to view those changes.";
  }

  getUploads(source) {
    return [...this.pendingUploads.values()]
      .filter(upload => source.includes(`/${upload.path}`) || source.includes(upload.path))
      .map(({ path, content }) => ({ path, content }));
  }

  renderGroup(group) {
    const section = element(document, "section", "visual-group");
    const heading = element(document, "div", "group-heading");
    const copy = document.createElement("div");
    const title = element(document, "h3", "", group.label);
    const count = element(document, "p", "muted small", `${group.records.length} ${group.records.length === 1 ? "item" : "items"}`);
    copy.append(title, count);
    const addButton = element(document, "button", "button secondary small-button", "+ Add item");
    addButton.type = "button";
    addButton.addEventListener("click", () => this.addItem(group));
    heading.append(copy, addButton);
    const list = element(document, "div", "content-list");
    group.records.forEach((record, index) => list.append(this.renderRecord(group, record, index)));
    if (!group.records.length) list.append(element(document, "div", "empty-group", "No items yet. Add one to get started."));
    section.append(heading, list);
    group.section = section;
    group.list = list;
    this.groupsRoot.append(section);
  }

  renderRecord(group, record, index) {
    const values = readRecord(record);
    const item = element(document, "article", "content-item");
    const thumb = element(document, "div", "content-thumb");
    if (values.image) {
      const image = document.createElement("img");
      const upload = [...this.pendingUploads.values()].find(entry => values.image === `/${entry.path}`);
      image.src = upload?.preview || this.previewUrl(values.image);
      image.alt = "";
      thumb.append(image);
    } else {
      thumb.textContent = values.emoji || "✦";
    }
    const copy = element(document, "div", "content-item-copy");
    copy.append(element(document, "strong", "", values.title || "(Untitled)"));
    const subtitle = values.status || values.tag || values.handle || values.description || values.linkUrl || "";
    copy.append(element(document, "span", "", subtitle));
    const actions = element(document, "div", "content-item-actions");
    const edit = element(document, "button", "button secondary small-button", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => this.openDialog(group, record, false));
    const up = element(document, "button", "button ghost small-button", "↑");
    up.type = "button";
    up.setAttribute("aria-label", "Move item up");
    up.disabled = index === 0;
    up.addEventListener("click", () => this.moveItem(group, index, -1));
    const down = element(document, "button", "button ghost small-button", "↓");
    down.type = "button";
    down.setAttribute("aria-label", "Move item down");
    down.disabled = index === group.records.length - 1;
    down.addEventListener("click", () => this.moveItem(group, index, 1));
    const remove = element(document, "button", "button danger small-button", "Remove");
    remove.type = "button";
    remove.addEventListener("click", () => this.removeItem(group, index));
    actions.append(edit, up, down, remove);
    item.append(thumb, copy, actions);
    return item;
  }

  addItem(group) {
    const template = group.records[0];
    if (!template) return;
    const wrapper = template.wrapper.cloneNode(true);
    const root = wrapper.matches(group.selector) ? wrapper : wrapper.querySelector(group.selector);
    const record = { kind: group.kind, root, wrapper, uploads: [], isNew: true };
    const values = emptyValues(group.kind);
    this.openDialog(group, record, true, values);
  }

  openDialog(group, record, isNew, initialValues) {
    const values = initialValues || readRecord(record);
    const draft = { group, record, isNew, values: { ...values }, uploads: new Map() };
    for (const path of record.uploads || []) {
      if (this.pendingUploads.has(path)) draft.uploads.set(path, this.pendingUploads.get(path));
    }
    this.current = draft;
    this.fieldsRoot.replaceChildren();
    document.getElementById("entry-dialog-title").textContent = `${isNew ? "Add" : "Edit"} ${kindNames[group.kind]}`;
    document.getElementById("entry-dialog-error").textContent = "";
    for (const [key, label, type, fullWidth] of fieldSets[group.kind]) {
      this.addField(draft, key, label, type, Boolean(fullWidth));
    }
    this.dialog.showModal();
  }

  addField(draft, key, labelText, type, fullWidth) {
    const wrapper = element(document, "div", `entry-field${fullWidth || type === "textarea" || type === "image" ? " full-width" : ""}`);
    const label = document.createElement("label");
    label.textContent = labelText;
    if (type === "image") {
      const pathInput = document.createElement("input");
      pathInput.type = "text";
      pathInput.value = draft.values[key] || "";
      pathInput.placeholder = "/assets/logo.png or https://…";
      pathInput.dataset.field = key;
      const uploadLabel = element(document, "span", "field-hint", "Or upload PNG, JPEG, GIF, or WebP (up to 4 MB)");
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/png,image/jpeg,image/gif,image/webp";
      fileInput.className = "file-input";
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) {
          document.getElementById("entry-dialog-error").textContent = "Each image must be smaller than 4 MB.";
          fileInput.value = "";
          return;
        }
        const extension = ({ "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" })[file.type];
        if (!extension) {
          document.getElementById("entry-dialog-error").textContent = "Choose a PNG, JPEG, GIF, or WebP image.";
          fileInput.value = "";
          return;
        }
        const base64 = await this.fileToBase64(file);
        const uploadPath = `assets/portal-uploads/${slug(file.name.replace(/\.[^.]+$/, ""))}-${crypto.randomUUID().slice(0, 8)}.${extension}`;
        const upload = { path: uploadPath, content: base64, preview: `data:${file.type};base64,${base64}` };
        draft.uploads.set(uploadPath, upload);
        draft.values[key] = `/${uploadPath}`;
        pathInput.value = draft.values[key];
        previewImage.src = upload.preview;
        document.getElementById("entry-dialog-error").textContent = "";
      });
      label.append(pathInput, uploadLabel, fileInput);
      const preview = element(document, "div", "entry-image-preview");
      const previewImage = document.createElement("img");
      if (pathInput.value) previewImage.src = this.previewUrl(pathInput.value);
      previewImage.alt = "";
      preview.append(previewImage);
      pathInput.addEventListener("input", () => {
        const value = safeLink(pathInput.value);
        previewImage.src = value ? this.previewUrl(value) : "";
      });
      wrapper.append(label, preview);
    } else {
      const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
      if (type !== "textarea") input.type = type === "url" ? "text" : type;
      input.value = draft.values[key] || "";
      input.dataset.field = key;
      input.maxLength = key === "description" ? 3000 : 500;
      if (key === "title") input.required = true;
      label.append(input);
      wrapper.append(label);
    }
    this.fieldsRoot.append(wrapper);
  }

  async fileToBase64(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
  }

  previewUrl(value) {
    if (value.startsWith("/assets/")) return `https://twechon.com${value}`;
    return value;
  }

  saveDraft(event) {
    event.preventDefault();
    const draft = this.current;
    if (!draft) return;
    const values = { ...draft.values };
    for (const field of this.fieldsRoot.querySelectorAll("[data-field]")) values[field.dataset.field] = field.value;
    if (!values.title?.trim()) {
      document.getElementById("entry-dialog-error").textContent = "Add a title before saving.";
      return;
    }
    for (const key of ["linkUrl", "inlineLinkUrl"]) {
      if (values[key] && !safeLink(values[key])) {
        document.getElementById("entry-dialog-error").textContent = "Links must use https, http, mailto, or a site-relative URL.";
        return;
      }
    }
    for (const key of ["image", "characterImage"]) {
      if (values[key] && !safeImage(values[key])) {
        document.getElementById("entry-dialog-error").textContent = "Use an image from the site assets or upload an image.";
        return;
      }
    }
    if (draft.record.uploads) {
      for (const path of draft.record.uploads) this.pendingUploads.delete(path);
    }
    for (const [path, upload] of draft.uploads) this.pendingUploads.set(path, upload);
    draft.record.uploads = [...draft.uploads.keys()];
    updateRecord(draft.record, values, this.doc);
    if (draft.isNew) {
      const group = draft.group;
      group.container.append(draft.record.wrapper);
      group.records.push(draft.record);
    }
    this.render();
    this.syncSource();
    this.dialog.close();
  }

  moveItem(group, index, direction) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= group.records.length) return;
    const current = group.records[index];
    const next = group.records[nextIndex];
    if (direction < 0) group.container.insertBefore(current.wrapper, next.wrapper);
    else group.container.insertBefore(current.wrapper, next.wrapper.nextSibling);
    [group.records[index], group.records[nextIndex]] = [next, current];
    this.render();
    this.syncSource();
  }

  removeItem(group, index) {
    if (!window.confirm(`Remove "${readRecord(group.records[index]).title}" from this page?`)) return;
    const [record] = group.records.splice(index, 1);
    record.wrapper.remove();
    for (const path of record.uploads || []) this.pendingUploads.delete(path);
    this.render();
    this.syncSource();
  }

  render() {
    this.groupsRoot.replaceChildren();
    this.groups.forEach(group => this.renderGroup(group));
  }

  serialize() {
    const doctype = this.source.match(/^\s*(<!doctype[^>]*>)/i)?.[1] || "<!DOCTYPE html>";
    return `${doctype}\n${this.doc.documentElement.outerHTML}`;
  }

  syncSource() {
    if (!this.doc) return;
    this.sourceEditor.value = this.serialize();
    this.source = this.sourceEditor.value;
    this.onChange();
  }
}
