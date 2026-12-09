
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

  // Open the vehicle registration form
  addButton.addEventListener("click", () => {
    vehicleForm.reset();
    formPanel.hidden = false;

    formPanel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  // Close and reset the vehicle registration form
  cancelButton.addEventListener("click", () => {
    vehicleForm.reset();
    formPanel.hidden = true;
  });

  // Validate vehicle information before submission
  vehicleForm.addEventListener("submit", event => {
    event.preventDefault();

    if (!vehicleForm.reportValidity()) {
      return;
    }

    const formData = new FormData(vehicleForm);
    const vehicle = Object.fromEntries(formData.entries());

    const currentYear = new Date().getFullYear();

    const vehicleYear = Number(vehicle.year);
    const seats = Number(vehicle.seatingCapacity);
    const mileage = Number(vehicle.currentMileage || 0);

    // Rental rates are optional
    const dailyRate =
      vehicle.dailyRate.trim() === ""
        ? null
        : Number(vehicle.dailyRate);

    const weeklyRate =
      vehicle.weeklyRate.trim() === ""
        ? null
        : Number(vehicle.weeklyRate);

    const monthlyRate =
      vehicle.monthlyRate.trim() === ""
        ? null
        : Number(vehicle.monthlyRate);

    const errors = [];

    // Vehicle name
    if (!vehicle.name || vehicle.name.trim().length < 2) {
      errors.push("Vehicle name must contain at least 2 characters.");
    }

    // Make and model
    if (!vehicle.make || !vehicle.make.trim()) {
      errors.push("Vehicle make is required.");
    }

    if (!vehicle.model || !vehicle.model.trim()) {
      errors.push("Vehicle model is required.");
    }

    // Vehicle year
    if (
      !Number.isInteger(vehicleYear) ||
      vehicleYear < 1980 ||
      vehicleYear > currentYear
    ) {
      errors.push("Please enter a valid vehicle year.");
    }

    // Plate number
    if (!vehicle.plateNumber || !vehicle.plateNumber.trim()) {
      errors.push("Plate number is required.");
    }

    // Seating capacity
    if (!Number.isInteger(seats) || seats < 1 || seats > 100) {
      errors.push("Seating capacity must be between 1 and 100.");
    }

    // Optional rental rates: validate only when provided
    if (
      dailyRate !== null &&
      (!Number.isFinite(dailyRate) || dailyRate < 0)
    ) {
      errors.push("Daily rate cannot be negative or invalid.");
    }

    if (
      weeklyRate !== null &&
      (!Number.isFinite(weeklyRate) || weeklyRate < 0)
    ) {
      errors.push("Weekly rate cannot be negative or invalid.");
    }

    if (
      monthlyRate !== null &&
      (!Number.isFinite(monthlyRate) || monthlyRate < 0)
    ) {
      errors.push("Monthly rate cannot be negative or invalid.");
    }

    // Mileage
    if (!Number.isInteger(mileage) || mileage < 0) {
      errors.push("Mileage must be a non-negative whole number.");
    }

    // Display validation errors
    if (errors.length > 0) {
      alert(
        "Please correct the following:\n\n" +
        errors.map((error, index) => `${index + 1}. ${error}`).join("\n")
      );
      return;
    }

    // Clean and prepare vehicle information
    vehicle.name = vehicle.name.trim();
    vehicle.make = vehicle.make.trim();
    vehicle.model = vehicle.model.trim();
    vehicle.variant = (vehicle.variant || "").trim();
    vehicle.plateNumber = vehicle.plateNumber.trim().toUpperCase();
    vehicle.color = (vehicle.color || "").trim();
    vehicle.notes = (vehicle.notes || "").trim();

    vehicle.year = vehicleYear;
    vehicle.seatingCapacity = seats;
    vehicle.currentMileage = mileage;

    vehicle.dailyRate = dailyRate;
    vehicle.weeklyRate = weeklyRate;
    vehicle.monthlyRate = monthlyRate;

    console.log("Validated vehicle information:", vehicle);

    alert(
      "Vehicle information is valid!\n\n" +
      "Vehicle: " + vehicle.name + "\n" +
      "Plate Number: " + vehicle.plateNumber + "\n\n" +
      "Database saving will be implemented next."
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
