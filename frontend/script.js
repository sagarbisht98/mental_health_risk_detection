(() => {
  "use strict";

  const form = document.getElementById("predict-form");
  const submitBtn = document.getElementById("submit-btn");
  const resetBtn = document.getElementById("reset-btn");
  const errorRetryBtn = document.getElementById("error-retry-btn");
  const stressGroup = document.getElementById("stress_level_group");
  const stressInput = document.getElementById("stress_level");
  const states = Object.fromEntries(["idle", "loading", "result", "error"].map((name) => [name, document.getElementById(`state-${name}`)]));
  const progressBar = document.querySelector('[role="progressbar"]');
  const progressFill = document.getElementById("progress-fill");
  const completionCount = document.getElementById("completion-count");
  const requiredFields = ["age", "gender", "country", "academic_level", "most_used_platform", "purpose_of_use", "avg_daily_usage_hours", "daily_unlocks", "study_hours", "physical_activity_hours", "sleep_hours_per_night", "stress_level"];

  function showState(name) {
    Object.entries(states).forEach(([key, element]) => { element.hidden = key !== name; });
  }

  function fieldFor(input) { return input.closest(".field"); }

  function setFieldError(input, message) {
    const field = fieldFor(input);
    if (!field) return;
    field.classList.add("field-error");
    const messageEl = field.querySelector(".error-msg");
    if (messageEl) messageEl.textContent = message;
    input.setAttribute("aria-invalid", "true");
  }

  function clearFieldError(input) {
    const field = fieldFor(input);
    if (!field) return;
    field.classList.remove("field-error");
    const messageEl = field.querySelector(".error-msg");
    if (messageEl) messageEl.textContent = "";
    input.removeAttribute("aria-invalid");
  }

  function clearAllErrors() {
    form.querySelectorAll(".field").forEach((field) => field.classList.remove("field-error"));
    form.querySelectorAll(".error-msg").forEach((message) => { message.textContent = ""; });
    form.querySelectorAll("[aria-invalid='true']").forEach((input) => input.removeAttribute("aria-invalid"));
  }

  function updateProgress() {
    const completed = requiredFields.filter((name) => String(new FormData(form).get(name) || "").trim() !== "").length;
    const percentage = Math.round((completed / requiredFields.length) * 100);
    progressFill.style.width = `${percentage}%`;
    progressBar.setAttribute("aria-valuenow", String(completed));
    completionCount.textContent = `${completed} of ${requiredFields.length}`;
  }

  function collectPayload() {
    const values = new FormData(form);
    const numeric = (name) => {
      const raw = values.get(name);
      if (raw === "" || raw === null) return NaN;
      return Number(raw);
    };
    return {
      age: numeric("age"), gender: values.get("gender") || "", country: String(values.get("country") || "").trim(),
      academic_level: values.get("academic_level") || "", most_used_platform: values.get("most_used_platform") || "",
      purpose_of_use: values.get("purpose_of_use") || "", avg_daily_usage_hours: numeric("avg_daily_usage_hours"),
      daily_unlocks: numeric("daily_unlocks"), study_hours: numeric("study_hours"),
      physical_activity_hours: numeric("physical_activity_hours"), sleep_hours_per_night: numeric("sleep_hours_per_night"),
      stress_level: values.get("stress_level") || "",
    };
  }

  function validate(data) {
    const errors = [];
    const numberRules = [
      ["age", 10, 100, true], ["avg_daily_usage_hours", 0, 24], ["daily_unlocks", 0, 10000, true],
      ["study_hours", 0, 24], ["physical_activity_hours", 0, 24], ["sleep_hours_per_night", 0, 24],
    ];
    numberRules.forEach(([name, min, max, integer]) => {
      const input = document.getElementById(name);
      const value = data[name];
      if (!Number.isFinite(value)) errors.push([input, "Please enter a number."]);
      else if (value < min || value > max) errors.push([input, `Enter a value from ${min} to ${max}.`]);
      else if (integer && !Number.isInteger(value)) errors.push([input, "Please enter a whole number."]);
    });
    ["gender", "country", "academic_level", "most_used_platform", "purpose_of_use"].forEach((name) => {
      const input = document.getElementById(name);
      if (!String(data[name] || "").trim()) errors.push([input, "Please complete this field."]);
    });
    if (!data.stress_level) errors.push([stressInput, "Choose the option that feels closest."]);
    return errors;
  }

  function setSubmitting(active) {
    submitBtn.disabled = active;
    submitBtn.classList.toggle("loading", active);
  }

  function renderResult(score) {
    const boundedScore = Math.max(0, Math.min(10, score));
    document.getElementById("score-number").textContent = boundedScore.toFixed(2);
    document.getElementById("score-ring").style.setProperty("--score-angle", `${boundedScore * 36}deg`);
    showState("result");
  }

  function renderError(title, message) {
    document.getElementById("error-label").textContent = title;
    document.getElementById("error-copy").textContent = message;
    showState("error");
  }

  function mapServerErrors(detail) {
    if (!Array.isArray(detail)) return false;
    let found = false;
    detail.forEach((entry) => {
      const fieldName = Array.isArray(entry.loc) ? entry.loc[entry.loc.length - 1] : null;
      const input = fieldName === "stress_level" ? stressInput : document.getElementById(fieldName);
      if (input) {
        setFieldError(input, "Please check this answer.");
        found = true;
      }
    });
    return found;
  }

  stressGroup.querySelectorAll(".seg-btn").forEach((button) => {
    button.addEventListener("click", () => {
      stressGroup.querySelectorAll(".seg-btn").forEach((option) => {
        const selected = option === button;
        option.classList.toggle("active", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      stressInput.value = button.dataset.value;
      clearFieldError(stressInput);
      updateProgress();
    });
  });

  form.addEventListener("input", (event) => {
    if (event.target.matches("input, select")) {
      clearFieldError(event.target);
      updateProgress();
    }
  });
  form.addEventListener("change", (event) => {
    if (event.target.matches("input, select")) {
      clearFieldError(event.target);
      updateProgress();
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAllErrors();
    const payload = collectPayload();
    const errors = validate(payload);
    if (errors.length) {
      errors.forEach(([input, message]) => setFieldError(input, message));
      errors[0][0].focus();
      return;
    }

    setSubmitting(true);
    showState("loading");
    try {
      const response = await fetch("/predict", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null);
      if (response.status === 422) {
        const matched = body && mapServerErrors(body.detail);
        renderError("A few answers need a check", matched ? "The fields to review are marked in the form. Update them and submit again." : "Please review the form and try again.");
        return;
      }
      if (!response.ok) {
        renderError("We couldn’t create your estimate", "The model couldn’t process this response. Please try again in a moment.");
        return;
      }
      if (!body || typeof body.predicted_mental_health_score !== "number" || !Number.isFinite(body.predicted_mental_health_score)) {
        renderError("The result wasn’t available", "The server returned an unexpected response. Please try again.");
        return;
      }
      renderResult(body.predicted_mental_health_score);
    } catch {
      renderError("We couldn’t reach the app", "Check that the local server is running, then try submitting your reflection again.");
    } finally {
      setSubmitting(false);
    }
  });

  function returnToForm() {
    showState("idle");
    document.getElementById("form-title").scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("age").focus({ preventScroll: true });
  }
  resetBtn.addEventListener("click", returnToForm);
  errorRetryBtn.addEventListener("click", returnToForm);
  updateProgress();
  showState("idle");
})();
