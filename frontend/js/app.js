
"use strict";


// Temporary vehicle storage (will be replaced by Google Sheets later)
const registeredVehicles = [];
let editingVehicleId = null;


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

      const values = [
        `${vehicle.name} (${vehicle.year})`,
        vehicle.plateNumber,
        vehicle.transmission,
        vehicle.dailyRate === null
          ? "Not set"
          : JuanDriveUtils.currency(vehicle.dailyRate),
        vehicle.status
      ];

      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      const actionsCell = document.createElement("td");
      const editButton = document.createElement("button");
      const deleteButton = document.createElement("button");

      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.className = "secondary-button";
      editButton.addEventListener("click", () => {
        editVehicle(vehicle.id);
      });

      deleteButton.type = "button";
      deleteButton.textContent = "Delete";
      deleteButton.className = "secondary-button";
      deleteButton.addEventListener("click", () => {
        deleteVehicle(vehicle.id);
      });

      actionsCell.append(editButton, deleteButton);
      row.appendChild(actionsCell);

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

function editVehicle(vehicleId) {
  const vehicle = registeredVehicles.find(
    item => item.id === vehicleId
  );

  if (!vehicle) {
    alert("Vehicle record not found.");
    return;
  }

  const formPanel = document.getElementById("vehicleFormPanel");
  const vehicleForm = document.getElementById("vehicleForm");

  if (!formPanel || !vehicleForm) return;

  editingVehicleId = vehicleId;

  const fields = {
    vehicleName: vehicle.name,
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    vehicleYear: vehicle.year,
    vehicleVariant: vehicle.variant,
    vehiclePlate: vehicle.plateNumber,
    vehicleColor: vehicle.color,
    vehicleTransmission: vehicle.transmission,
    vehicleFuel: vehicle.fuelType,
    vehicleSeats: vehicle.seatingCapacity,
    vehicleDailyRate: vehicle.dailyRate ?? "",
    vehicleWeeklyRate: vehicle.weeklyRate ?? "",
    vehicleMonthlyRate: vehicle.monthlyRate ?? "",
    vehicleStatus: vehicle.status,
    vehicleMileage: vehicle.currentMileage,
    vehicleNotes: vehicle.notes
  };

  Object.entries(fields).forEach(([id, value]) => {
    const field = document.getElementById(id);
    if (field) field.value = value ?? "";
  });

  const heading = formPanel.querySelector("h2, h3");
  if (heading) heading.textContent = "Edit Vehicle";

  const saveButton = vehicleForm.querySelector(
    'button[type="submit"]'
  );

  if (saveButton) saveButton.textContent = "Update Vehicle";

  formPanel.hidden = false;
  formPanel.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function deleteVehicle(vehicleId) {
  const vehicleIndex = registeredVehicles.findIndex(
    item => item.id === vehicleId
  );

  if (vehicleIndex === -1) {
    alert("Vehicle record not found.");
    return;
  }

  const vehicle = registeredVehicles[vehicleIndex];

  const confirmed = confirm(
    `Are you sure you want to delete ${vehicle.name} (${vehicle.plateNumber})?`
  );

  if (!confirmed) return;

  registeredVehicles.splice(vehicleIndex, 1);

  renderVehicleTable();

  alert("Vehicle deleted successfully.");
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
  editingVehicleId = null;
  formPanel.hidden = true;

  const heading = formPanel.querySelector("h2, h3");
  if (heading) heading.textContent = "Add Vehicle";

  const saveButton = vehicleForm.querySelector(
    'button[type="submit"]'
  );

  if (saveButton) saveButton.textContent = "Save Vehicle";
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


if (editingVehicleId) {
  const existingIndex = registeredVehicles.findIndex(
    item => item.id === editingVehicleId
  );

  if (existingIndex !== -1) {
    registeredVehicles[existingIndex] = {
      ...vehicle,
      id: editingVehicleId
    };
  }

  editingVehicleId = null;
} else {
  registeredVehicles.push(vehicle);
}

renderVehicleTable();

vehicleForm.reset();
formPanel.hidden = true;

const heading = formPanel.querySelector("h2, h3");
if (heading) heading.textContent = "Add Vehicle";

const saveButton = vehicleForm.querySelector(
  'button[type="submit"]'
);

if (saveButton) saveButton.textContent = "Save Vehicle";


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
