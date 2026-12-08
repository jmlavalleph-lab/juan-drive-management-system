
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

  function cleanup() {
    completed = true;
    script.remove();

    if (window[callbackName] === handleResponse) {
      delete window[callbackName];
    }

    clearTimeout(timeout);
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
      updateConnectionStatus("Backend returned an invalid response.");
      console.error("Invalid backend response:", response);
    }
  }

  window[callbackName] = handleResponse;

  script.onerror = () => {
    if (completed) return;

    cleanup();
    updateConnectionStatus("Backend connection failed.");
    console.error("Could not load the Apps Script endpoint.");
  };

  const timeout = setTimeout(() => {
    if (completed) return;

    cleanup();
    updateConnectionStatus("Connection timed out.");
    console.error("JUAN DRIVE backend request timed out.");
  }, 15000);

  script.src =
    JUAN_DRIVE_API +
    "?callback=" +
    encodeURIComponent(callbackName) +
    "&_=" +
    Date.now();

  document.head.appendChild(script);
}

document.addEventListener("DOMContentLoaded", () => {
  const dateElement = JuanDriveUtils.element("currentDate");

  dateElement.textContent = JuanDriveUtils.today();

  JuanDriveNavigation.init();

  const refreshButton = JuanDriveUtils.element("refreshDashboard");

  refreshButton.addEventListener("click", () => {
    dateElement.textContent =
      "Last refreshed: " + JuanDriveUtils.today();

    testBackendConnection();
  });

  testBackendConnection();

  console.info("JUAN DRIVE frontend initialized.");
});
