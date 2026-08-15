// ─── Sélection des éléments DOM ───────────────────────────────────────────────
const inputs           = document.querySelectorAll("input[required]")
const cookieForm       = document.querySelector("form")
const cookiesList      = document.querySelector(".cookies-list")
const displayCookieBtn = document.querySelector(".display-cookie-btn")
const infoTxt          = document.querySelector(".info-txt")
const toastsContainer  = document.querySelector(".toasts-container")

// ─── Stockage : on garde nos cookies dans localStorage ────────────────────────
// Structure : { nomDuCookie: valeurDuCookie, ... }
function getSavedCookies() {
  return JSON.parse(localStorage.getItem("myCookies") || "{}")
}

function saveCookies(cookiesObj) {
  localStorage.setItem("myCookies", JSON.stringify(cookiesObj))
}

// ─── 1 & 2. Validation des inputs ─────────────────────────────────────────────
inputs.forEach(input => {
  input.addEventListener("invalid", handleValidation)
  input.addEventListener("input",   handleValidation)
})

function handleValidation(e) {
  if (e.type === "invalid") {
    if (e.target.name === "name") {
      e.target.setCustomValidity("Le nom est requis (lettres, chiffres, _ et - uniquement)")
    } else {
      e.target.setCustomValidity("Ce champ ne peut pas être vide")
    }
  } else if (e.type === "input") {
    e.target.setCustomValidity("")
    if (e.target.name === "name" && e.target.value) {
      const regex = /^[a-zA-Z0-9_\-]+$/
      if (!regex.test(e.target.value)) {
        e.target.setCustomValidity("Caractères non autorisés (lettres, chiffres, _ et - seulement)")
      }
    }
  }
}

// ─── 3. Création du cookie via le formulaire ───────────────────────────────────
cookieForm.addEventListener("submit", handleForm)

function handleForm(e) {
  e.preventDefault()

  // Vérification manuelle
  let isValid = true
  inputs.forEach(input => {
    if (!input.value.trim()) {
      input.setCustomValidity("Ce champ ne peut pas être vide")
      input.reportValidity()
      isValid = false
    }
  })
  if (!isValid) return

  // Récupérer nom et valeur
  const nameInput  = document.querySelector("input[name='name']")
  const valueInput = document.querySelector("input[name='value']")

  const cookieName  = nameInput.value.trim()
  const cookieValue = valueInput.value.trim()

  // Vérifier si déjà existant
  const cookies       = getSavedCookies()
  const alreadyExists = cookieName in cookies

  // Enregistrement dans localStorage
  cookies[cookieName] = cookieValue
  saveCookies(cookies)

  // Reset formulaire
  cookieForm.reset()

  // 6. Toast
  if (alreadyExists) {
    createToast({ name: cookieName, state: "modifié", color: "#FF9800" })
  } else {
    createToast({ name: cookieName, state: "créé",    color: "#4CAF50" })
  }
}

// ─── 4. Affichage des cookies au clic sur le bouton ───────────────────────────
displayCookieBtn.addEventListener("click", renderCookies)

function renderCookies() {
  // Vider la liste
  cookiesList.innerHTML = ""

  const cookies = getSavedCookies()
  const entries = Object.entries(cookies)

  if (entries.length === 0) {
    infoTxt.textContent = "🍪 Pas de cookies à afficher, créez-en un !"
    setTimeout(() => { infoTxt.textContent = "" }, 2000)
    return
  }

  infoTxt.textContent = ""

  entries.forEach(([name, value]) => {
    const li = document.createElement("li")
    li.innerHTML = `
      <p><span>Nom</span> : ${escapeHtml(name)}</p>
      <p><span>Valeur</span> : ${escapeHtml(value)}</p>
      <button class="delete-btn" aria-label="Supprimer ${escapeHtml(name)}">✕</button>
    `

    // 5. Suppression au clic sur la croix
    li.querySelector(".delete-btn").addEventListener("click", () => {
      deleteCookie(name, li)
    })

    cookiesList.appendChild(li)
  })
}

// ─── Protection XSS ───────────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement("div")
  div.textContent = str
  return div.innerHTML
}

// ─── 5. Suppression d'un cookie ───────────────────────────────────────────────
function deleteCookie(name, element) {
  // Supprimer du localStorage
  const cookies = getSavedCookies()
  delete cookies[name]
  saveCookies(cookies)

  // Animation puis retrait du DOM
  element.style.animation = "fadeOut 0.25s ease forwards"
  element.addEventListener("animationend", () => {
    element.remove()
    if (cookiesList.children.length === 0) {
      infoTxt.textContent = "🍪 Tous les cookies ont été supprimés !"
      setTimeout(() => { infoTxt.textContent = "" }, 2000)
    }
  }, { once: true })

  // 6. Toast suppression
  createToast({ name, state: "supprimé", color: "#f44336" })
}

// ─── 6. Système de toasts ─────────────────────────────────────────────────────
let toastCount = 0
const MAX_TOASTS = 5

function createToast({ name, state, color }) {
  if (toastCount >= MAX_TOASTS) {
    const oldest = toastsContainer.querySelector(".toast")
    if (oldest) { oldest.remove(); toastCount-- }
  }

  const toast = document.createElement("p")
  toast.className = "toast"
  toast.textContent = `🍪 Cookie « ${name} » ${state} avec succès !`
  toast.style.cssText = `background-color:${color}; animation: slideInRight 0.3s ease-out forwards;`

  toastsContainer.appendChild(toast)
  toastCount++

  setTimeout(() => {
    toast.style.animation = "slideOutRight 0.3s ease-out forwards"
    toast.addEventListener("animationend", () => {
      toast.remove()
      toastCount--
    }, { once: true })
  }, 2500)
}

// ─── Animations CSS injectées ─────────────────────────────────────────────────
const style = document.createElement("style")
style.textContent = `
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(110%); }
    to   { opacity: 1; transform: translateX(0);    }
  }
  @keyframes slideOutRight {
    from { opacity: 1; transform: translateX(0);    }
    to   { opacity: 0; transform: translateX(110%); }
  }
  @keyframes fadeOut {
    from { opacity: 1; transform: scale(1);    }
    to   { opacity: 0; transform: scale(0.95); }
  }

  .cookies-list li {
    position: relative;
    padding-right: 48px;
  }

  .delete-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    background: #ff4757;
    color: white;
    border: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    transition: transform 0.25s ease, background 0.2s ease;
  }
  .delete-btn:hover {
    transform: rotate(90deg);
    background: #c0392b;
  }
`
document.head.appendChild(style)