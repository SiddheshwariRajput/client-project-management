(() => {
  "use strict";

  const dialog = document.querySelector("#offerDialog");
  const signupForm = document.querySelector("#signupForm");
  const emailInput = document.querySelector("#emailAddress");
  const couponArea = document.querySelector("#couponArea");
  const couponCode = document.querySelector("#couponCode");
  const copyButton = document.querySelector("#copyCoupon");
  const copyFeedback = document.querySelector("#copyFeedback");

  // Keep the timing and storage keys together so the offer is easy to tune.
  const SETTINGS = {
    delay: 30_000,
    capDays: 7,
    coupon: "NORTHSTAR15",
    closedKey: "northstarOfferClosedAt",
    signedUpKey: "northstarOfferSignedUp",
    visitKey: "northstarOfferTriggeredThisVisit"
  };

  let timerId;
  let hasTriggered = false;

  function readDate(key) {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function isWithinFrequencyCap() {
    if (localStorage.getItem(SETTINGS.signedUpKey) === "yes") return true;

    const closedAt = readDate(SETTINGS.closedKey);
    const capMs = SETTINGS.capDays * 24 * 60 * 60 * 1000;
    return closedAt > 0 && Date.now() - closedAt < capMs;
  }

  function canShowOffer() {
    return !isWithinFrequencyCap() &&
      sessionStorage.getItem(SETTINGS.visitKey) !== "yes" &&
      !hasTriggered;
  }

  function showOffer() {
    if (!canShowOffer() || dialog.open) return;

    hasTriggered = true;
    sessionStorage.setItem(SETTINGS.visitKey, "yes");
    window.clearTimeout(timerId);
    dialog.showModal();

    // Focus the email field after the dialog has entered the document.
    window.requestAnimationFrame(() => emailInput.focus());
  }

  function closeOffer() {
    if (dialog.open) dialog.close();
  }

  function rememberDismissal() {
    if (localStorage.getItem(SETTINGS.signedUpKey) !== "yes") {
      localStorage.setItem(SETTINGS.closedKey, String(Date.now()));
    }
  }

  // Native cancel handles Escape; this event also lets us apply the 7-day cap.
  dialog.addEventListener("cancel", rememberDismissal);
  dialog.addEventListener("close", rememberDismissal);

  document.querySelector("#closeDialog").addEventListener("click", closeOffer);
  document.querySelector("#noThanks").addEventListener("click", closeOffer);

  // A pointer leaving through the top edge is the desktop exit-intent signal.
  document.addEventListener("mouseout", (event) => {
    if (event.clientY <= 0 && !event.relatedTarget && !event.toElement) {
      showOffer();
    }
  });

  // On touch-sized screens, wait until the visitor has scrolled halfway down.
  const isSmallScreen = window.matchMedia("(max-width: 680px), (pointer: coarse)").matches;
  if (isSmallScreen) {
    window.addEventListener("scroll", () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0 && window.scrollY / scrollable >= 0.5) showOffer();
    }, { passive: true });
  }

  // The timer is the fallback trigger on desktop and mobile.
  if (canShowOffer()) {
    timerId = window.setTimeout(showOffer, SETTINGS.delay);
  }

  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!signupForm.reportValidity()) return;

    // This front-end demo stores the sign-up locally; connect your email platform here.
    localStorage.setItem(SETTINGS.signedUpKey, "yes");
    localStorage.removeItem(SETTINGS.closedKey);
    couponCode.textContent = SETTINGS.coupon;
    signupForm.hidden = true;
    document.querySelector(".offer-description").hidden = true;
    couponArea.hidden = false;
    document.querySelector("#noThanks").textContent = "Close";
  });

  async function copyCoupon() {
    const value = couponCode.textContent.trim();

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        // Older browsers and non-secure local previews use a temporary text field.
        const temporaryInput = document.createElement("textarea");
        temporaryInput.value = value;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        document.body.appendChild(temporaryInput);
        temporaryInput.select();
        const copied = document.execCommand("copy");
        temporaryInput.remove();
        if (!copied) throw new Error("Clipboard copy was not available");
      }

      copyFeedback.textContent = "Copied! Your code is ready to use.";
      copyButton.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><span>Copied</span>';
    } catch (error) {
      copyFeedback.textContent = "Copy isn't available here — select the code to copy it.";
    }
  }

  copyButton.addEventListener("click", copyCoupon);
})();
