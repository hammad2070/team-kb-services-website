const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");
const year = document.querySelector("#year");
const form = document.querySelector("#quoteForm");
const formNote = document.querySelector("#formNote");
const reviewPanel = document.querySelector(".review-panel");
const reviewGrid = document.querySelector(".review-grid");

year.textContent = new Date().getFullYear();

menuButton.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

nav.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    nav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
  }
});

function buildMailto(formData) {
  const subject = encodeURIComponent(`Soumission Team KB Services - ${formData.get("service")}`);
  const body = encodeURIComponent(
    [
      `Nom: ${formData.get("name")}`,
      `Telephone: ${formData.get("phone")}`,
      `Email: ${formData.get("email")}`,
      `Adresse: ${formData.get("address") || "Non fournie"}`,
      `Service: ${formData.get("service")}`,
      "",
      `Message: ${formData.get("message") || "Aucun message"}`,
    ].join("\n")
  );

  return `mailto:info@teamkbservices.com?subject=${subject}&body=${body}`;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const payload = Object.fromEntries(data.entries());
  const submitButton = form.querySelector("button[type='submit']");

  submitButton.disabled = true;
  formNote.textContent = "Envoi de votre demande...";

  try {
    const response = await fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error("Submission API is not available.");
    }

    const result = await response.json();

    form.reset();
    formNote.textContent = result.customerAcknowledgmentSent
      ? "Merci! Nous avons recu votre demande. Un courriel de confirmation a ete envoye."
      : "Merci! Nous avons recu votre demande. L'equipe vous contactera bientot.";
  } catch (error) {
    formNote.textContent = "Le formulaire local n'est pas connecte. Votre application courriel va s'ouvrir.";
    window.location.href = buildMailto(data);
  } finally {
    submitButton.disabled = false;
  }
});

async function loadGoogleReviews() {
  if (!reviewPanel || !reviewGrid) {
    return;
  }

  try {
    const response = await fetch("/api/google-reviews");

    if (!response.ok) {
      throw new Error("Google reviews are not configured.");
    }

    const data = await response.json();

    if (data.url) {
      const reviewLink = reviewPanel.querySelector("a");
      reviewLink.href = data.url;
    }

    const rating = reviewPanel.querySelector(".rating");
    if (data.rating && data.totalReviews) {
      rating.textContent = `${data.rating} / 5 sur Google (${data.totalReviews} avis)`;
    }

    if (Array.isArray(data.reviews) && data.reviews.length) {
      reviewGrid.innerHTML = data.reviews
        .map(
          (review) => `
            <article>
              <span>${"★".repeat(Math.round(review.rating || 5))}</span>
              <p>${review.text || "Avis Google sans commentaire."}</p>
              <strong>${review.author || "Client Google"}</strong>
            </article>
          `
        )
        .join("");
    }
  } catch (error) {
    console.info("Google reviews are using placeholders until API keys are configured.");
  }
}

loadGoogleReviews();
