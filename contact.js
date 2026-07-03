(function () {
  "use strict";

  // Replace these with your EmailJS dashboard values (contact.js)
  var EMAILJS_PUBLIC_KEY = "YOUR_PUBLIC_KEY";
  var EMAILJS_SERVICE_ID = "YOUR_SERVICE_ID";
  var EMAILJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";

  var form = document.getElementById("contactForm");
  if (!form) return;

  if (typeof emailjs !== "undefined") {
    emailjs.init(EMAILJS_PUBLIC_KEY);
  }

  var nameInput = document.getElementById("name");
  var emailInput = document.getElementById("email");
  var subjectInput = document.getElementById("subject");
  var messageInput = document.getElementById("message");
  var captchaCheck = document.getElementById("captchaCheck");
  var messageCounter = document.getElementById("messageCounter");
  var messageHint = document.getElementById("messageHint");
  var submitBtn = document.getElementById("submitBtn");
  var statusEl = document.getElementById("formStatus");

  var MAX_MESSAGE = 750;
  var WARNING_THRESHOLD = 600;
  var invalidPattern = /[*/+\-<>]{3,}/;
  var excessiveSpecials = /[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF\u00E7\u011F\u0131\u00F6\u015F\u00FC\u00C7\u011E\u0130\u00D6\u015E\u00DC\s.,!?@()'"&:;]/g;

  function getDict() {
    var lang = document.documentElement.getAttribute("lang") || "tr";
    var pack = window.ERN_I18N || {};
    return pack[lang] || pack.tr || {};
  }

  function t(key, fallback) {
    var dict = getDict();
    return dict[key] || fallback;
  }

  function sanitizeValue(value) {
    var clean = (value || "").replace(/\s+/g, " ").trim();
    clean = clean.replace(excessiveSpecials, "");
    return clean;
  }

  function isMeaningless(value) {
    if (!value) return true;
    var normalized = value.replace(/\s/g, "");
    if (normalized.length < 2) return true;
    if (/^(.)\1{5,}$/.test(normalized)) return true;
    return false;
  }

  function setFieldError(fieldName, message) {
    var target = document.getElementById("error-" + fieldName);
    if (!target) return;
    target.textContent = message || "";
    target.classList.toggle("is-visible", Boolean(message));
  }

  function validateName() {
    var value = sanitizeValue(nameInput.value);
    nameInput.value = value;
    if (isMeaningless(value)) {
      setFieldError("name", t("cf_error_name_required", "Please enter your name."));
      return false;
    }
    if (value.length < 2) {
      setFieldError("name", t("cf_error_name_short", "Name is too short."));
      return false;
    }
    if (invalidPattern.test(value)) {
      setFieldError("name", t("cf_error_invalid_chars", "Unsupported character pattern."));
      return false;
    }
    setFieldError("name", "");
    return true;
  }

  function validateEmail() {
    var value = sanitizeValue(emailInput.value).toLowerCase();
    emailInput.value = value;
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!value) {
      setFieldError("email", t("cf_error_email_required", "Please enter your email."));
      return false;
    }
    if (!emailRe.test(value)) {
      setFieldError("email", t("cf_error_email_invalid", "Please enter a valid email."));
      return false;
    }
    setFieldError("email", "");
    return true;
  }

  function validateSubject() {
    var value = sanitizeValue(subjectInput.value);
    subjectInput.value = value;
    if (isMeaningless(value)) {
      setFieldError("subject", t("cf_error_subject_required", "Please add a subject."));
      return false;
    }
    if (invalidPattern.test(value)) {
      setFieldError("subject", t("cf_error_invalid_chars", "Unsupported character pattern."));
      return false;
    }
    setFieldError("subject", "");
    return true;
  }

  function updateCounter() {
    var len = messageInput.value.length;
    messageCounter.textContent = len + " / " + MAX_MESSAGE;
    messageCounter.classList.toggle("is-warn", len >= WARNING_THRESHOLD && len < MAX_MESSAGE);
    messageCounter.classList.toggle("is-limit", len >= MAX_MESSAGE);
    if (len >= WARNING_THRESHOLD) {
      messageHint.textContent = t("cf_message_warning", "You are approaching the character limit.");
    } else {
      messageHint.textContent = t("cf_message_hint", "Please include timeline, target users and key goals.");
    }
  }

  function validateMessage() {
    var value = sanitizeValue(messageInput.value);
    messageInput.value = value;
    updateCounter();
    if (isMeaningless(value) || value.length < 20) {
      setFieldError("message", t("cf_error_message_short", "Please provide more detail in your message."));
      return false;
    }
    if (invalidPattern.test(value)) {
      setFieldError("message", t("cf_error_invalid_chars", "Unsupported character pattern."));
      return false;
    }
    setFieldError("message", "");
    return true;
  }

  function validateCaptcha() {
    if (!captchaCheck.checked) {
      setFieldError("captcha", t("cf_error_captcha", "Please verify that you are human."));
      return false;
    }
    setFieldError("captcha", "");
    return true;
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    form.classList.toggle("is-loading", isLoading);
  }

  function setStatus(type, text) {
    statusEl.textContent = text || "";
    statusEl.classList.remove("is-success", "is-error");
    if (type) statusEl.classList.add(type === "success" ? "is-success" : "is-error");
  }

  [nameInput, emailInput, subjectInput, messageInput].forEach(function (input) {
    input.addEventListener("blur", function () {
      if (input === nameInput) validateName();
      if (input === emailInput) validateEmail();
      if (input === subjectInput) validateSubject();
      if (input === messageInput) validateMessage();
    });
    input.addEventListener("input", function () {
      if (input === messageInput) updateCounter();
      if (input.id) setFieldError(input.id, "");
    });
  });

  captchaCheck.addEventListener("change", function () {
    setFieldError("captcha", "");
  });

  updateCounter();

  document.addEventListener("ern:languageChanged", updateCounter);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    setStatus("", "");

    var valid =
      validateName() &&
      validateEmail() &&
      validateSubject() &&
      validateMessage() &&
      validateCaptcha();

    if (!valid) {
      setStatus("error", t("cf_submit_error", "Please correct the highlighted fields and try again."));
      return;
    }

    setLoading(true);
    setStatus("", t("cf_submit_loading", "Sending your request..."));

    if (typeof emailjs === "undefined") {
      setLoading(false);
      setStatus("error", t("cf_submit_fallback", "Something went wrong. Please email us directly."));
      return;
    }

    emailjs
      .sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, form)
      .then(function () {
        form.reset();
        captchaCheck.checked = false;
        updateCounter();
        setStatus("success", t("cf_submit_success", "Thank you. Your request has been received. We will reply shortly."));
      })
      .catch(function () {
        setStatus("error", t("cf_submit_fallback", "Something went wrong. Please email us directly."));
      })
      .finally(function () {
        setLoading(false);
      });
  });
})();
