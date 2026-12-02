const STORAGE_POSTS_KEY = "pulso_sonoro_posts_v1";
const STORAGE_PROFILE_KEY = "pulso_sonoro_profile_v1";

const initialPosts = [
  {
    id: 1,
    type: "review",
    title: "Clásico atemporal en vivo",
    artist: "Banda / Artista de ejemplo",
    rating: 5,
    link: "",
    text: "La energía del estribillo y el arreglo de guitarras hacen que vuelva a escucharlo entero.",
    likes: 4,
    comments: []
  },
  {
    id: 2,
    type: "video",
    title: "Sesión acústica recomendada",
    artist: "Sesión en vivo",
    rating: 4,
    link: "https://www.youtube.com",
    text: "Buen sonido y toma limpia; ideal para escuchar tranquilos.",
    likes: 2,
    comments: []
  }
];

const defaultProfile = {
  name: "Melómano/a",
  bio: "Compartiendo reseñas, temas del momento y videos que valen la pena.",
  track: "Aún sin fijar",
  genres: "Pop, Rock, Indie"
};

function normalizePost(post) {
  return {
    ...post,
    comments: Array.isArray(post.comments) ? post.comments : []
  };
}

function loadPosts() {
  try {
    const saved = localStorage.getItem(STORAGE_POSTS_KEY);
    if (!saved) return initialPosts.map(normalizePost);
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.map(normalizePost) : initialPosts.map(normalizePost);
  } catch (err) {
    return initialPosts.map(normalizePost);
  }
}

function savePosts() {
  try {
    localStorage.setItem(STORAGE_POSTS_KEY, JSON.stringify(posts));
  } catch (err) {
    // Continuar en memoria si el almacenamiento falla
  }
}

function loadProfile() {
  try {
    const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!saved) return { ...defaultProfile };
    return { ...defaultProfile, ...JSON.parse(saved) };
  } catch (err) {
    return { ...defaultProfile };
  }
}

function saveProfile() {
  try {
    localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    // Ignorar errores de almacenamiento
  }
}

let posts = loadPosts();
let profile = loadProfile();
let currentFilter = "all";
let searchQuery = "";
let editingPostId = null;
let editingCommentKey = null;

const feedList = document.getElementById("feed-list");
const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");
const chips = document.querySelectorAll(".chip");
const form = document.getElementById("post-form");
const editProfileBtn = document.getElementById("edit-profile-btn");
const searchInput = document.getElementById("search-input");
const clearSearchBtn = document.getElementById("clear-search-btn");

const typeLabels = {
  review: "Reseña",
  song: "Música",
  video: "Video"
};

function getYouTubeId(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        const id = parsed.searchParams.get("v");
        return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
      }
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
        const id = parts[1];
        return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
      }
    }
    return null;
  } catch (err) {
    return null;
  }
}

function renderMedia(link) {
  if (!link) return "";
  const ytId = getYouTubeId(link);
  if (ytId) {
    return `
      <div class="video-embed">
        <iframe
          src="https://www.youtube.com/embed/${escapeAttr(ytId)}"
          title="Reproductor de YouTube"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          loading="lazy"
        ></iframe>
      </div>
    `;
  }
  return `<a class="media-link" href="${escapeAttr(link)}" target="_blank" rel="noopener noreferrer">Abrir enlace multimedia ↗</a>`;
}

function renderStars(count) {
  const safeCount = Math.min(5, Math.max(1, Number(count) || 5));
  return "★".repeat(safeCount) + "☆".repeat(5 - safeCount);
}

function renderProfile() {
  document.getElementById("profile-name").textContent = profile.name;
  document.getElementById("profile-bio").textContent = profile.bio;
  document.getElementById("profile-track").textContent = profile.track;
  document.getElementById("profile-genres").textContent = profile.genres;
}

function renderPostEditForm(post) {
  return `
    <div class="edit-box" data-edit-post-box="${post.id}">
      <select class="edit-select" id="edit-type-${post.id}">
        <option value="review" ${post.type === "review" ? "selected" : ""}>Reseña</option>
        <option value="song" ${post.type === "song" ? "selected" : ""}>Música</option>
        <option value="video" ${post.type === "video" ? "selected" : ""}>Video</option>
      </select>
      <input class="edit-input" id="edit-title-${post.id}" type="text" value="${escapeAttr(post.title)}" placeholder="Título" />
      <input class="edit-input" id="edit-artist-${post.id}" type="text" value="${escapeAttr(post.artist)}" placeholder="Artista o creador" />
      <select class="edit-select" id="edit-rating-${post.id}">
        <option value="5" ${Number(post.rating) === 5 ? "selected" : ""}>★★★★★ (5/5)</option>
        <option value="4" ${Number(post.rating) === 4 ? "selected" : ""}>★★★★☆ (4/5)</option>
        <option value="3" ${Number(post.rating) === 3 ? "selected" : ""}>★★★☆☆ (3/5)</option>
        <option value="2" ${Number(post.rating) === 2 ? "selected" : ""}>★★☆☆☆ (2/5)</option>
        <option value="1" ${Number(post.rating) === 1 ? "selected" : ""}>★☆☆☆☆ (1/5)</option>
      </select>
      <input class="edit-input" id="edit-link-${post.id}" type="text" value="${escapeAttr(post.link || "")}" placeholder="Enlace opcional" />
      <textarea class="edit-textarea" id="edit-text-${post.id}" rows="3" placeholder="Reseña o comentario">${escapeHtml(post.text)}</textarea>
      <div class="post-actions">
        <button type="button" class="btn-mini save-post-edit-btn" data-id="${post.id}">Guardar cambios</button>
        <button type="button" class="btn-mini cancel-post-edit-btn" data-id="${post.id}">Cancelar</button>
      </div>
    </div>
  `;
}

function renderComments(post) {
  const itemsHtml = (post.comments || []).map((comment) => {
    const key = `${post.id}-${comment.id}`;
    if (editingCommentKey === key) {
      return `
        <div class="comment-item">
          <input
            type="text"
            class="comment-input edit-comment-input"
            id="edit-comment-input-${post.id}-${comment.id}"
            value="${escapeAttr(comment.text)}"
          />
          <div class="post-actions" style="margin-top: 6px;">
            <button type="button" class="btn-mini save-comment-edit-btn" data-post-id="${post.id}" data-comment-id="${comment.id}">Guardar</button>
            <button type="button" class="btn-mini cancel-comment-edit-btn">Cancelar</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="comment-item">
        <p class="comment-text">${escapeHtml(comment.text)}</p>
        <div class="post-actions">
          <button type="button" class="btn-mini edit-comment-btn" data-post-id="${post.id}" data-comment-id="${comment.id}">Editar</button>
          <button type="button" class="btn-mini btn-danger delete-comment-btn" data-post-id="${post.id}" data-comment-id="${comment.id}">Eliminar</button>
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="comments-box">
      <div class="muted" style="font-size: 0.85rem; margin-bottom: 6px;">Comentarios (${post.comments.length})</div>
      ${itemsHtml}
      <form class="comment-form add-comment-form" data-post-id="${post.id}">
        <input
          type="text"
          class="comment-input"
          name="commentText"
          placeholder="Escribí un comentario..."
          required
        />
        <button type="submit" class="btn-mini">Comentar</button>
      </form>
    </div>
  `;
}

function renderFeed() {
  const byType = currentFilter === "all"
    ? posts
    : posts.filter((p) => p.type === currentFilter);

  const query = searchQuery.trim().toLowerCase();
  const filtered = query
    ? byType.filter((p) =>
        p.title.toLowerCase().includes(query) ||
        p.artist.toLowerCase().includes(query) ||
        p.text.toLowerCase().includes(query)
      )
    : byType;

  if (filtered.length === 0) {
    const emptyMsg = query
      ? `No se encontraron resultados para "${escapeHtml(searchQuery)}".`
      : "No hay publicaciones en este filtro todavía.";
    feedList.innerHTML = `<div class="card"><p class="muted">${emptyMsg}</p></div>`;
    return;
  }

  feedList.innerHTML = filtered.map((post) => {
    const isEditing = editingPostId === post.id;

    return `
      <article class="card">
        <div class="post-top">
          <span class="post-type">${typeLabels[post.type] || post.type}</span>
          <span class="rating">${renderStars(post.rating)}</span>
        </div>
        ${isEditing ? renderPostEditForm(post) : `
          <h3 class="post-title">${escapeHtml(post.title)}</h3>
          <p class="post-artist">${escapeHtml(post.artist)}</p>
          <p class="post-text">${escapeHtml(post.text)}</p>
          ${renderMedia(post.link)}
        `}
        <div class="post-footer">
          <div class="post-actions">
            <span class="muted">Comunidad</span>
            ${!isEditing ? `
              <button type="button" class="btn-mini edit-post-btn" data-id="${post.id}">Editar</button>
              <button type="button" class="btn-mini btn-danger delete-post-btn" data-id="${post.id}">Eliminar</button>
            ` : ""}
          </div>
          <button type="button" class="like-btn" data-id="${post.id}">♥ ${post.likes}</button>
        </div>
        ${renderComments(post)}
      </article>
    `;
  }).join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeAttr(str) {
  return String(str).replaceAll('"', "&quot;");
}

if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (clearSearchBtn) {
      clearSearchBtn.hidden = searchQuery.trim().length === 0;
    }
    renderFeed();
  });
}

if (clearSearchBtn) {
  clearSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    clearSearchBtn.hidden = true;
    renderFeed();
  });
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("active"));
    panels.forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    currentFilter = chip.dataset.filter;
    renderFeed();
  });
});

feedList.addEventListener("submit", (e) => {
  const commentForm = e.target.closest(".add-comment-form");
  if (!commentForm) return;
  e.preventDefault();

  const postId = Number(commentForm.dataset.postId);
  const input = commentForm.querySelector('input[name="commentText"]');
  const text = input ? input.value.trim() : "";
  if (!text) return;

  const post = posts.find((p) => p.id === postId);
  if (!post) return;

  post.comments.push({
    id: Date.now(),
    text
  });

  savePosts();
  renderFeed();
});

feedList.addEventListener("click", (e) => {
  const likeBtn = e.target.closest(".like-btn");
  if (likeBtn) {
    const id = Number(likeBtn.dataset.id);
    const post = posts.find((p) => p.id === id);
    if (post) {
      post.likes += 1;
      savePosts();
      renderFeed();
    }
    return;
  }

  const deletePostBtn = e.target.closest(".delete-post-btn");
  if (deletePostBtn) {
    const id = Number(deletePostBtn.dataset.id);
    if (!confirm("¿Seguro que querés eliminar esta publicación?")) return;
    posts = posts.filter((p) => p.id !== id);
    if (editingPostId === id) editingPostId = null;
    savePosts();
    renderFeed();
    return;
  }

  const editPostBtn = e.target.closest(".edit-post-btn");
  if (editPostBtn) {
    editingPostId = Number(editPostBtn.dataset.id);
    editingCommentKey = null;
    renderFeed();
    return;
  }

  const cancelPostEditBtn = e.target.closest(".cancel-post-edit-btn");
  if (cancelPostEditBtn) {
    editingPostId = null;
    renderFeed();
    return;
  }

  const savePostEditBtn = e.target.closest(".save-post-edit-btn");
  if (savePostEditBtn) {
    const id = Number(savePostEditBtn.dataset.id);
    const post = posts.find((p) => p.id === id);
    if (!post) return;

    const newType = document.getElementById(`edit-type-${id}`).value;
    const newTitle = document.getElementById(`edit-title-${id}`).value.trim();
    const newArtist = document.getElementById(`edit-artist-${id}`).value.trim();
    const newRating = Number(document.getElementById(`edit-rating-${id}`).value);
    const newLink = document.getElementById(`edit-link-${id}`).value.trim();
    const newText = document.getElementById(`edit-text-${id}`).value.trim();

    if (!newTitle || !newArtist || !newText) return;

    post.type = newType;
    post.title = newTitle;
    post.artist = newArtist;
    post.rating = newRating;
    post.link = newLink;
    post.text = newText;

    editingPostId = null;
    savePosts();
    renderFeed();
    return;
  }

  const deleteCommentBtn = e.target.closest(".delete-comment-btn");
  if (deleteCommentBtn) {
    const postId = Number(deleteCommentBtn.dataset.postId);
    const commentId = Number(deleteCommentBtn.dataset.commentId);
    if (!confirm("¿Eliminar este comentario?")) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    post.comments = post.comments.filter((c) => c.id !== commentId);
    if (editingCommentKey === `${postId}-${commentId}`) editingCommentKey = null;
    savePosts();
    renderFeed();
    return;
  }

  const editCommentBtn = e.target.closest(".edit-comment-btn");
  if (editCommentBtn) {
    const postId = Number(editCommentBtn.dataset.postId);
    const commentId = Number(editCommentBtn.dataset.commentId);
    editingCommentKey = `${postId}-${commentId}`;
    renderFeed();
    return;
  }

  const cancelCommentEditBtn = e.target.closest(".cancel-comment-edit-btn");
  if (cancelCommentEditBtn) {
    editingCommentKey = null;
    renderFeed();
    return;
  }

  const saveCommentEditBtn = e.target.closest(".save-comment-edit-btn");
  if (saveCommentEditBtn) {
    const postId = Number(saveCommentEditBtn.dataset.postId);
    const commentId = Number(saveCommentEditBtn.dataset.commentId);
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const comment = post.comments.find((c) => c.id === commentId);
    const input = document.getElementById(`edit-comment-input-${postId}-${commentId}`);
    if (!comment || !input) return;

    const updatedText = input.value.trim();
    if (!updatedText) return;

    comment.text = updatedText;
    editingCommentKey = null;
    savePosts();
    renderFeed();
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const newPost = {
    id: Date.now(),
    type: document.getElementById("post-type").value,
    title: document.getElementById("post-title").value.trim(),
    artist: document.getElementById("post-artist").value.trim(),
    rating: Number(document.getElementById("post-rating").value),
    link: document.getElementById("post-link").value.trim(),
    text: document.getElementById("post-text").value.trim(),
    likes: 0,
    comments: []
  };

  posts.unshift(newPost);
  savePosts();
  form.reset();

  tabs.forEach((t) => t.classList.remove("active"));
  panels.forEach((p) => p.classList.remove("active"));
  document.querySelector('.tab[data-tab="feed"]').classList.add("active");
  document.getElementById("tab-feed").classList.add("active");
  currentFilter = "all";
  chips.forEach((c) => c.classList.toggle("active", c.dataset.filter === "all"));
  renderFeed();
});

editProfileBtn.addEventListener("click", () => {
  const name = prompt("Tu nombre o apodo musical:", profile.name);
  if (name && name.trim()) profile.name = name.trim();

  const track = prompt("Canción o álbum fijado del momento:", profile.track);
  if (track && track.trim()) profile.track = track.trim();

  const genres = prompt("Tus géneros favoritos:", profile.genres);
  if (genres && genres.trim()) profile.genres = genres.trim();

  saveProfile();
  renderProfile();
});

renderProfile();
renderFeed();
