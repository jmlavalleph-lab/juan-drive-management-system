
"use strict";


// Temporary vehicle storage (will be replaced by Google Sheets later)
const registeredVehicles = [];

function renderVehicleTable() {
  const tableBody = document.getElementById("vehicleTableBody");
  const recordCount = document.getElementById("fleetRecordCount");

  if (!tableBody) return;

  tableBody.replaceChildren();

  if (registeredVehicles.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.className = "empty-state";
    cell.textContent = "No vehicles registered yet.";

    row.appendChild(cell);
    tableBody.appendChild(row);
  } else {
    registeredVehicles.forEach(vehicle => {
      const row = document.createElement("tr");

      const vehicleCell = document.createElement("td");
      vehicleCell.textContent =
        `${vehicle.name} (${vehicle.year})`;

      const plateCell = document.createElement("td");
      plateCell.textContent = vehicle.plateNumber;

      const transmissionCell = document.createElement("td");
      transmissionCell.textContent = vehicle.transmission;

      const rateCell = document.createElement("td");
      rateCell.textContent =
        vehicle.dailyRate === null
          ? "Not set"
          : JuanDriveUtils.currency(vehicle.dailyRate);

      const statusCell = document.createElement("td");
      statusCell.textContent = vehicle.status;

      const actionsCell = document.createElement("td");
      actionsCell.textContent = "—";

      row.append(
        vehicleCell,
        plateCell,
        transmissionCell,
        rateCell,
        statusCell,
        actionsCell
      );

      tableBody.appendChild(row);
    });
  }

  if (recordCount) {
    recordCount.textContent =
      `${registeredVehicles.length} ${
        registeredVehicles.length === 1 ? "vehicle" : "vehicles"
      }`;
  }

  updateFleetCounters();
}

function updateFleetCounters() {
  const total = registeredVehicles.length;

  const available = registeredVehicles.filter(
    vehicle => vehicle.status === "Available"
  ).length;

  const rented = registeredVehicles.filter(
    vehicle => vehicle.status === "Rented"
  ).length;

  const maintenance = registeredVehicles.filter(
    vehicle => vehicle.status === "Maintenance"
  ).length;

  document.getElementById("fleetTotal").textContent = total;
  document.getElementById("fleetAvailable").textContent = available;
  document.getElementById("fleetRented").textContent = rented;
  document.getElementById("fleetMaintenance").textContent = maintenance;
}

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
    vehicleForm.reset();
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

    if (!vehicleForm.reportValidity()) return;

    const formData = new FormData(vehicleForm);
    const formValues = Object.fromEntries(formData.entries());

    const currentYear = new Date().getFullYear();
    const vehicleYear = Number(formValues.year);
    const seats = Number(formValues.seatingCapacity);
    const mileage = Number(formValues.currentMileage || 0);

    const parseOptionalRate = value =>
      value.trim() === "" ? null : Number(value);

    const dailyRate = parseOptionalRate(formValues.dailyRate);
    const weeklyRate = parseOptionalRate(formValues.weeklyRate);
    const monthlyRate = parseOptionalRate(formValues.monthlyRate);

    const errors = [];

    if (formValues.name.trim().length < 2) {
      errors.push("Vehicle name must contain at least 2 characters.");
    }

    if (!formValues.make.trim()) {
      errors.push("Vehicle make is required.");
    }

    if (!formValues.model.trim()) {
      errors.push("Vehicle model is required.");
    }

    if (
      !Number.isInteger(vehicleYear) ||
      vehicleYear < 1980 ||
      vehicleYear > currentYear
    ) {
      errors.push("Please enter a valid vehicle year.");
    }

    if (!formValues.plateNumber.trim()) {
      errors.push("Plate number is required.");
    }

    if (!Number.isInteger(seats) || seats < 1 || seats > 100) {
      errors.push("Seating capacity must be between 1 and 100.");
    }

    if (!formValues.transmission) {
      errors.push("Please select a transmission.");
    }

    if (!formValues.fuelType) {
      errors.push("Please select a fuel type.");
    }

    for (const [label, rate] of [
      ["Daily", dailyRate],
      ["Weekly", weeklyRate],
      ["Monthly", monthlyRate]
    ]) {
      if (rate !== null && (!Number.isFinite(rate) || rate < 0)) {
        errors.push(`${label} rate must be zero or greater.`);
      }
    }

    if (!Number.isInteger(mileage) || mileage < 0) {
      errors.push("Mileage must be a non-negative whole number.");
    }

    if (errors.length > 0) {
      alert(
        "Please correct the following:\n\n" +
        errors.map((error, index) => `${index + 1}. ${error}`).join("\n")
      );
      return;
    }

    const vehicle = {
      id: crypto.randomUUID(),
      name: formValues.name.trim(),
      make: formValues.make.trim(),
      model: formValues.model.trim(),
      year: vehicleYear,
      variant: (formValues.variant || "").trim(),
      plateNumber: formValues.plateNumber.trim().toUpperCase(),
      color: (formValues.color || "").trim(),
      transmission: formValues.transmission,
      fuelType: formValues.fuelType,
      seatingCapacity: seats,
      dailyRate,
      weeklyRate,
      monthlyRate,
      status: formValues.status,
      currentMileage: mileage,
      notes: (formValues.notes || "").trim()
    };

    registeredVehicles.push(vehicle);

    renderVehicleTable();

    vehicleForm.reset();
    formPanel.hidden = true;

    alert(
      "Vehicle registered successfully!\n\n" +
      "Vehicle: " + vehicle.name + "\n" +
      "Plate Number: " + vehicle.plateNumber
    );

    console.log("Registered vehicles:", registeredVehicles);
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
