
"use strict";

const JUAN_DRIVE_API =
  "https://script.google.com/macros/s/AKfycbwBUD_hRtICSIUakbSASGbpLOPCvvHtMK_kDPAI7M04mLN7xI8vMgho4pg9zs7GL2TXBQ/exec";

function updateConnectionStatus(message, connected = false) {
  const statusElement = document.querySelector(".live-indicator");

  if (!statusElement) return;

  statusElement.textContent = message;
  statusElement.style.color = connected ? "#16a34a" : "#d97706";
}

function testBackendConnection() {
  updateConnectionStatus("Connecting to database...");

  const callbackName = "juanDriveConnectionCallback";
  const script = document.createElement("script");

  let completed = false;

  const timeout = setTimeout(() => {
    if (completed) return;
    cleanup();
    updateConnectionStatus("Connection timed out.");
  }, 15000);

  function cleanup() {
    completed = true;
    script.remove();
    clearTimeout(timeout);

    if (window[callbackName] === handleResponse) {
      delete window[callbackName];
    }
  }

  function handleResponse(response) {
    cleanup();

    if (response && response.success === true) {
      updateConnectionStatus(
        "Backend connected: " + response.application,
        true
      );
      console.info("JUAN DRIVE backend connected.", response);
    } else {
      updateConnectionStatus("Invalid backend response.");
    }
  }

  window[callbackName] = handleResponse;

  script.onerror = () => {
    if (completed) return;
    cleanup();
    updateConnectionStatus("Backend connection failed.");
  };

  script.src =
    JUAN_DRIVE_API +
    "?callback=" +
    encodeURIComponent(callbackName) +
    "&_=" +
    Date.now();

  document.head.appendChild(script);
}


function initializeVehicleForm() {
  const addButton = document.getElementById("addVehicle");
  const cancelButton = document.getElementById("cancelVehicle");
  const formPanel = document.getElementById("vehicleFormPanel");
  const vehicleForm = document.getElementById("vehicleForm");

  if (!addButton || !cancelButton || !formPanel || !vehicleForm) {
    console.error("Vehicle form elements are missing.");
    return;
  }

  addButton.addEventListener("click", () => {
    formPanel.hidden = false;

    formPanel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  cancelButton.addEventListener("click", () => {
    vehicleForm.reset();
    formPanel.hidden = true;
  });

  vehicleForm.addEventListener("submit", event => {
    event.preventDefault();

    alert(
      "Vehicle registration form is working! " +
      "Database saving will be added next."
    );
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const dateElement = JuanDriveUtils.element("currentDate");

  dateElement.textContent = JuanDriveUtils.today();

  JuanDriveNavigation.init();

  const refreshButton = JuanDriveUtils.element("refreshDashboard");

  if (refreshButton) {
    refreshButton.addEventListener("click", () => {
      dateElement.textContent =
        "Last refreshed: " + JuanDriveUtils.today();

      testBackendConnection();
    });
  }

  initializeVehicleForm();
  testBackendConnection();

  console.info("JUAN DRIVE frontend initialized.");
});
