document.addEventListener("DOMContentLoaded", () => {
  // Initialisation centrale des interactions communes a toutes les pages.
  setCurrentYear();
  setActiveNavLink();
  setupAccordions();
  setupProjectTitleMirror();
  setupInteractiveCards();
  setupPdfModal();
  setupImageModal();
  setupVideoModal();
  setupPdfDownloadFallbacks();
  setupLightbox();
  setupScrollAnimations();
  setupScrollProgress();
  setupImageFallbacks();
  setupBackToTop();
});

function isRemoteUrl(url) {
  return /^https?:\/\//i.test(url || "");
}

async function resolveWithFallback(primaryUrl, fallbackUrl) {
  if (!primaryUrl) {
    return fallbackUrl || "";
  }

  if (!fallbackUrl) {
    return primaryUrl;
  }

  if (isRemoteUrl(primaryUrl)) {
    return primaryUrl;
  }

  // En mode file://, les verifications de presence locale sont limitees: on privilegie l'URL d'exemple.
  if (window.location.protocol === "file:") {
    return fallbackUrl;
  }

  try {
    const headResponse = await fetch(primaryUrl, { method: "HEAD", cache: "no-store" });
    if (headResponse.ok) {
      return primaryUrl;
    }

    // Certains serveurs refusent HEAD (405); on tente alors une verification GET.
    if (headResponse.status === 405) {
      const getResponse = await fetch(primaryUrl, { method: "GET", cache: "no-store" });
      return getResponse.ok ? primaryUrl : fallbackUrl;
    }

    return fallbackUrl;
  } catch (_error) {
    return fallbackUrl;
  }
}

function setCurrentYear() {
  // Remplit automatiquement l'annee dans le footer commun.
  const placeholders = document.querySelectorAll("[data-current-year]");
  const year = new Date().getFullYear();
  placeholders.forEach((node) => {
    node.textContent = String(year);
  });
}

function setActiveNavLink() {
  // Active le lien correspondant a la page ouverte.
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".main-nav a").forEach((link) => {
    const href = link.getAttribute("href");
    if (href === currentPage || (currentPage === "" && href === "index.html")) {
      link.classList.add("is-active");
    }
  });
}

function setupAccordions() {
  // Gere l'ouverture/fermeture animee des accordions de la page d'accueil.
  const items = document.querySelectorAll(".accordion-item");
  if (!items.length) {
    return;
  }

  const closeItem = (item) => {
    const trigger = item.querySelector(".accordion-trigger");
    const content = item.querySelector(".accordion-content");
    item.classList.remove("is-open");
    trigger.setAttribute("aria-expanded", "false");
    content.style.maxHeight = "0px";
  };

  const openItem = (item) => {
    const trigger = item.querySelector(".accordion-trigger");
    const content = item.querySelector(".accordion-content");
    item.classList.add("is-open");
    trigger.setAttribute("aria-expanded", "true");
    content.style.maxHeight = `${content.scrollHeight}px`;
  };

  items.forEach((item) => {
    const trigger = item.querySelector(".accordion-trigger");
    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      items.forEach((entry) => closeItem(entry));
      if (!isOpen) {
        openItem(item);
      }
    });
  });

  window.addEventListener("resize", () => {
    const opened = document.querySelector(".accordion-item.is-open");
    if (!opened) {
      return;
    }
    const content = opened.querySelector(".accordion-content");
    content.style.maxHeight = `${content.scrollHeight}px`;
  });
}

function setupProjectTitleMirror() {
  // Synchronise le champ de titre avec l'affichage en grand format.
  const input = document.getElementById("projectTitleInput");
  const display = document.getElementById("projectTitleDisplay");
  if (!input || !display) {
    return;
  }

  const updateTitle = () => {
    const value = input.value.trim();
    display.textContent = value || "مشروعي المهني";
  };

  input.addEventListener("input", updateTitle);
  updateTitle();
}

function setupInteractiveCards() {
  // Ajoute une interaction clavier/souris aux cartes cliquables.
  const cards = document.querySelectorAll(".click-card");
  if (!cards.length) {
    return;
  }

  const activateCard = (targetCard) => {
    cards.forEach((card) => {
      card.classList.remove("is-active");
      card.setAttribute("aria-pressed", "false");
    });
    targetCard.classList.add("is-active");
    targetCard.setAttribute("aria-pressed", "true");
  };

  cards.forEach((card, index) => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-pressed", "false");

    card.addEventListener("click", () => activateCard(card));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activateCard(card);
      }
    });

    if (index === 0) {
      activateCard(card);
    }
  });
}

function setupPdfModal() {
  // Ouvre un PDF dans une fenetre modale centrale.
  const modal = document.getElementById("pdfModal");
  const frame = document.getElementById("pdfFrame");
  const title = document.getElementById("pdfModalTitle");
  const closeButton = document.getElementById("pdfModalClose");
  const triggers = document.querySelectorAll(".open-pdf");

  if (!modal || !frame || !title || !closeButton || !triggers.length) {
    return;
  }

  const openModal = (pdfPath, label) => {
    frame.src = `${pdfPath}#view=FitH`;
    title.textContent = label || "عرض الوثيقة";
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    frame.src = "";
    document.body.classList.remove("no-scroll");
  };

  triggers.forEach((button) => {
    button.addEventListener("click", async () => {
      const resolvedPdf = await resolveWithFallback(button.dataset.pdf, button.dataset.pdfFallback);
      openModal(resolvedPdf, button.dataset.title);
    });
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
}

function setupImageModal() {
  // Ouvre une image locale dans une fenetre modale centrale.
  const modal = document.getElementById("imageModal");
  const image = document.getElementById("imageModalImage");
  const title = document.getElementById("imageModalTitle");
  const closeButton = document.getElementById("imageModalClose");
  const fallback = document.getElementById("imageModalFallback");
  const triggers = document.querySelectorAll(".open-image");

  if (!modal || !image || !title || !closeButton || !fallback || !triggers.length) {
    return;
  }

  const openModal = (imagePath, label) => {
    fallback.hidden = true;
    image.hidden = false;
    image.src = imagePath;
    image.alt = label || "Image";
    title.textContent = label || "عرض الصورة";
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };

  const closeModal = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    image.src = "";
    image.alt = "";
    fallback.hidden = true;
    image.hidden = false;
    document.body.classList.remove("no-scroll");
  };

  image.addEventListener("error", () => {
    image.hidden = true;
    fallback.hidden = false;
  });

  triggers.forEach((button) => {
    button.addEventListener("click", () => {
      openModal(button.dataset.image, button.dataset.title);
    });
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
}

function setupVideoModal() {
  // Ouvre une video locale dans une fenetre modale centrale.
  const modal = document.getElementById("videoModal");
  const video = document.getElementById("videoModalVideo");
  const source = document.getElementById("videoModalSource");
  const title = document.getElementById("videoModalTitle");
  const closeButton = document.getElementById("videoModalClose");
  const triggers = document.querySelectorAll(".open-video");

  if (!modal || !video || !source || !title || !closeButton || !triggers.length) {
    return;
  }

  const openModal = (videoPath, label) => {
    source.src = videoPath;
    title.textContent = label || "عرض الفيديو";
    video.load();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };

  const closeModal = () => {
    video.pause();
    source.src = "";
    video.load();
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  };

  triggers.forEach((button) => {
    button.addEventListener("click", () => {
      openModal(button.dataset.video, button.dataset.title);
    });
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
}

function setupPdfDownloadFallbacks() {
  // Remplace le lien local par une URL d'exemple si le PDF n'existe pas.
  const downloadLinks = document.querySelectorAll("a[data-fallback-href]");
  if (!downloadLinks.length) {
    return;
  }

  downloadLinks.forEach(async (link) => {
    const primaryHref = link.getAttribute("href");
    const fallbackHref = link.dataset.fallbackHref;
    const resolvedHref = await resolveWithFallback(primaryHref, fallbackHref);

    link.setAttribute("href", resolvedHref);

    if (resolvedHref === fallbackHref && isRemoteUrl(resolvedHref)) {
      link.removeAttribute("download");
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
      link.setAttribute("title", "Ouverture du PDF exemple en ligne");
    }
  });
}

function setupLightbox() {
  // Affiche les images en plein ecran avec navigation prev/next.
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const closeButton = document.getElementById("lightboxClose");
  const prevButton = document.getElementById("lightboxPrev");
  const nextButton = document.getElementById("lightboxNext");
  const images = Array.from(document.querySelectorAll(".gallery-image"));

  if (
    !lightbox ||
    !lightboxImage ||
    !lightboxCaption ||
    !closeButton ||
    !prevButton ||
    !nextButton ||
    !images.length
  ) {
    return;
  }

  let activeIndex = 0;

  const renderImage = () => {
    const target = images[activeIndex];
    lightboxImage.src = target.getAttribute("src");
    lightboxImage.alt = target.getAttribute("alt") || "Image";
    lightboxCaption.textContent = target.getAttribute("alt") || "Illustration";
  };

  const openLightbox = (index) => {
    activeIndex = index;
    renderImage();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };

  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  };

  const showNext = () => {
    activeIndex = (activeIndex + 1) % images.length;
    renderImage();
  };

  const showPrev = () => {
    activeIndex = (activeIndex - 1 + images.length) % images.length;
    renderImage();
  };

  images.forEach((image, index) => {
    image.addEventListener("click", () => openLightbox(index));
  });

  closeButton.addEventListener("click", closeLightbox);
  nextButton.addEventListener("click", showNext);
  prevButton.addEventListener("click", showPrev);

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("is-open")) {
      return;
    }

    if (event.key === "Escape") {
      closeLightbox();
    } else if (event.key === "ArrowRight") {
      showNext();
    } else if (event.key === "ArrowLeft") {
      showPrev();
    }
  });
}

function setupScrollAnimations() {
  // Anime les sections au scroll via IntersectionObserver.
  const blocks = document.querySelectorAll(".fade-section");
  if (!blocks.length) {
    return;
  }

  if (!("IntersectionObserver" in window)) {
    blocks.forEach((block) => block.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -40px 0px"
    }
  );

  blocks.forEach((block) => observer.observe(block));
}

function setupScrollProgress() {
  // Met a jour la barre de progression de lecture en haut de page.
  const progressBar = document.getElementById("scrollProgress");
  if (!progressBar) {
    return;
  }

  const updateProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    progressBar.style.width = `${Math.min(Math.max(ratio, 0), 1) * 100}%`;
  };

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();
}

function setupImageFallbacks() {
  // Si une image est absente, bascule d'abord sur une URL d'exemple puis affiche le placeholder si besoin.
  const frames = document.querySelectorAll(".media-frame");
  if (!frames.length) {
    return;
  }

  frames.forEach((frame) => {
    const image = frame.querySelector("img");
    if (!image) {
      return;
    }

    const markAsMissing = () => {
      frame.classList.add("is-missing");
    };

    const markAsReady = () => {
      frame.classList.remove("is-missing");
    };

    const tryFallbackOrMarkMissing = () => {
      const fallbackSrc = image.dataset.fallbackSrc;
      const alreadyTriedFallback = image.dataset.fallbackApplied === "true";

      if (fallbackSrc && !alreadyTriedFallback) {
        image.dataset.fallbackApplied = "true";
        image.src = fallbackSrc;
        return;
      }

      markAsMissing();
    };

    image.addEventListener("error", tryFallbackOrMarkMissing);
    image.addEventListener("load", markAsReady);

    if (image.complete && image.naturalWidth === 0) {
      tryFallbackOrMarkMissing();
    }
  });
}

function setupBackToTop() {
  const button = document.querySelector("[data-back-to-top]");
  if (!button) {
    return;
  }

  const toggleButton = () => {
    button.classList.toggle("is-visible", window.scrollY > 420);
  };

  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", toggleButton, { passive: true });
  toggleButton();
}
